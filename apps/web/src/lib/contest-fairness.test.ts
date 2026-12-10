import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildSubmissionFingerprint,
  classifyPlagiarismSeverity,
  compareCodeFingerprints,
  computeFairTeamScore,
  computeIcpcPenaltyMinutes,
} from "./contest-integrity";
import { getContestIntegrityReport, reviewContestPlagiarismFlag } from "./contest-fairness";
import {
  createContestRecord,
  createContestTeam,
  findActiveContestProctoring,
  getContestDetailsAndStandings,
  joinContestTeam,
  registerUserForContest,
  saveEvaluatedSubmission,
  unlockSolutionWithCredit,
} from "./data-adapter";
import { readDb, writeDb, type StoredSubmission } from "./store";

const originalDataDir = process.env.CONSINZO_DATA_DIR;
const tempDirs: string[] = [];

afterEach(() => {
  if (originalDataDir === undefined) {
    delete process.env.CONSINZO_DATA_DIR;
  } else {
    process.env.CONSINZO_DATA_DIR = originalDataDir;
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function setupTempCompetitionEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-fair-contest-"));
  tempDirs.push(dir);
  process.env.CONSINZO_DATA_DIR = dir;
  const db = readDb();
  const makeUser = (id: string, username: string) => ({
    id,
    username,
    email: `${username}@consinzo.test`,
    displayName: username,
    bio: "",
    githubUrl: "",
    websiteUrl: "",
    roles: id === "org-1" ? (["competition_organizer"] as const) : (["developer"] as const),
    passwordHash: "hash",
    totalPoints: 0,
    challengesCompleted: 0,
    securityMissionsCompleted: 0,
    createdAt: new Date().toISOString(),
  });
  db.users.push(
    { ...makeUser("org-1", "organizer_one"), roles: ["competition_organizer"] },
    { ...makeUser("u-alice", "alice_fair"), roles: ["developer"] },
    { ...makeUser("u-bob", "bob_fair"), roles: ["developer"] },
    { ...makeUser("u-charlie", "charlie_copy"), roles: ["developer"] }
  );
  writeDb(db);
}

function makeSub(params: {
  id: string;
  userId: string;
  challengeSlug: string;
  score: number;
  passed: boolean;
  createdAt: string;
  code: string;
  starterCode?: string;
}): StoredSubmission {
  const fp = buildSubmissionFingerprint(
    [{ path: "src/Vault.sol", content: params.code }],
    params.starterCode ? [{ path: "src/Vault.sol", content: params.starterCode }] : []
  );
  return {
    id: params.id,
    userId: params.userId,
    challengeSlug: params.challengeSlug,
    executionMode: "local-cli",
    runnerName: "evm-test",
    compilerVersion: "0.8.28",
    status: params.passed ? "passed" : "failed",
    compiled: true,
    score: params.score,
    maxPoints: 100,
    passed: params.passed,
    durationMs: 120,
    scoringBreakdown: {},
    publicTests: [],
    sanitizedLogs: [],
    fingerprint: fp,
    createdAt: params.createdAt,
  };
}

describe("Contest Anti-Plagiarism & Fair Play Engine", () => {
  it("detects identifier-renamed code clones while ignoring starter boilerplate and distinct solutions", () => {
    const starter = `
      // SPDX-License-Identifier: MIT
      pragma solidity ^0.8.28;
      contract VaultStarter {
        mapping(address => uint256) public balances;
        function deposit() external payable virtual {}
        function withdraw(uint256 amount) external virtual {}
      }
    `;

    const authorCode = `
      ${starter}
      contract FairVault is VaultStarter {
        bool private locked;
        modifier nonReentrant() {
          require(!locked, "REENTRANT");
          locked = true;
          _;
          locked = false;
        }
        function deposit() external payable override {
          require(msg.value > 0, "ZERO");
          balances[msg.sender] += msg.value;
        }
        function withdraw(uint256 amount) external override nonReentrant {
          require(balances[msg.sender] >= amount, "INSUFFICIENT");
          balances[msg.sender] -= amount;
          (bool ok, ) = payable(msg.sender).call{value: amount}("");
          require(ok, "SEND_FAILED");
        }
      }
    `;

    // Attacker renames variables, comments, and error strings while keeping identical structure
    const clonedCode = `
      ${starter}
      // Completely original implementation!!
      contract MyCustomTreasury is VaultStarter {
        bool private guardFlag;
        modifier noReentry() {
          require(!guardFlag, "NOPE");
          guardFlag = true;
          _;
          guardFlag = false;
        }
        function deposit() external payable override {
          require(msg.value > 0, "NEED_ETH");
          balances[msg.sender] += msg.value;
        }
        function withdraw(uint256 qty) external override noReentry {
          require(balances[msg.sender] >= qty, "TOO_HIGH");
          balances[msg.sender] -= qty;
          (bool sent, ) = payable(msg.sender).call{value: qty}("");
          require(sent, "XFER_ERR");
        }
      }
    `;

    // Genuinely distinct design using pull-payment credits array + owner fee split
    const originalCode = `
      ${starter}
      contract PullPaymentLedger is VaultStarter {
        address public immutable treasury;
        uint256 public totalEscrow;
        uint256[] private pendingTickets;
        mapping(address => uint256) private withdrawalCooldown;
        constructor(address _treasury) {
          treasury = _treasury;
        }
        function claimFee(uint256 bps) external {
          if (msg.sender != treasury) revert();
          for (uint256 i = 0; i < pendingTickets.length; i++) {
            totalEscrow += (pendingTickets[i] * bps) / 10_000;
          }
        }
      }
    `;

    const fpStarterOnly = buildSubmissionFingerprint(
      [{ path: "src/Vault.sol", content: starter }],
      [{ path: "src/Vault.sol", content: starter }]
    );
    expect(fpStarterOnly.winnowHashes.length).toBe(0);

    const fpAuthor = buildSubmissionFingerprint(
      [{ path: "src/Vault.sol", content: authorCode }],
      [{ path: "src/Vault.sol", content: starter }]
    );
    const fpClone = buildSubmissionFingerprint(
      [{ path: "src/Vault.sol", content: clonedCode }],
      [{ path: "src/Vault.sol", content: starter }]
    );
    const fpOriginal = buildSubmissionFingerprint(
      [{ path: "src/Vault.sol", content: originalCode }],
      [{ path: "src/Vault.sol", content: starter }]
    );

    const cloneComparison = compareCodeFingerprints(fpAuthor, fpClone);
    expect(cloneComparison.exactNormalizedMatch).toBe(true);
    expect(cloneComparison.similarityPercent).toBe(100);
    expect(classifyPlagiarismSeverity(cloneComparison.similarityPercent)).toBe("critical");

    const distinctComparison = compareCodeFingerprints(fpAuthor, fpOriginal);
    expect(distinctComparison.similarityPercent).toBeLessThan(78);
    expect(classifyPlagiarismSeverity(distinctComparison.similarityPercent)).toBeNull();
  });

  it("isolates pre-contest solves, enforces team caps & best-per-challenge scoring, locks live solutions, and disqualifies copycats", async () => {
    setupTempCompetitionEnv();
    const now = Date.now();
    const startIso = new Date(now - 60 * 60 * 1000).toISOString();
    const endIso = new Date(now + 24 * 60 * 60 * 1000).toISOString();
    const preContestIso = new Date(now - 72 * 60 * 60 * 1000).toISOString();

    await createContestRecord({
      slug: "fair-sprint-2026",
      title: "Fair Play Sprint 2026",
      description: "Strict anti-plagiarism and ICPC-style fair sprint.",
      contestType: "security",
      visibility: "public",
      status: "published",
      minTeamSize: 1,
      maxTeamSize: 2,
      scoringMethod: "icpc-penalty",
      fairPlay: {
        plagiarismCheckEnabled: true,
        similarityThreshold: 78,
        lockSolutionsDuringContest: true,
        blockCopyPaste: true,
      },
      startsAt: startIso,
      endsAt: endIso,
      challengeSlugs: ["erc20-token-vault", "reentrancy-vault-defense"],
      organizerId: "org-1",
      registeredUserIds: [],
      announcements: [],
    });

    await registerUserForContest("fair-sprint-2026", "u-alice");
    await registerUserForContest("fair-sprint-2026", "u-bob");
    await registerUserForContest("fair-sprint-2026", "u-charlie");

    // 1. Pre-contest solve of erc20-token-vault must NOT count in fair-sprint-2026
    await saveEvaluatedSubmission(
      makeSub({
        id: "sub-pre-alice",
        userId: "u-alice",
        challengeSlug: "erc20-token-vault",
        score: 100,
        passed: true,
        createdAt: preContestIso,
        code: "contract Pre { uint256 x; function a() public returns (uint256) { return x + 1; } }",
      }),
      { isSecurityMission: false, unlockPolicy: "on_pass" }
    );

    // 2. While active in fair-sprint-2026, Alice has 1 solve credit from pre-contest pass,
    //    but unlocking reentrancy-vault-defense solution during the live contest MUST be locked!
    await expect(
      unlockSolutionWithCredit("u-alice", "reentrancy-vault-defense")
    ).rejects.toThrow(/locked/i);

    // 2b. Registered entrant receives strict anti-cheat IDE proctoring (copy/paste disabled),
    //     while non-contest challenge workspaces remain unaffected
    const proctorRegistered = await findActiveContestProctoring("u-alice", "reentrancy-vault-defense");
    expect(proctorRegistered.proctored).toBe(true);
    expect(proctorRegistered.blockCopyPaste).toBe(true);
    const proctorNonContestChallenge = await findActiveContestProctoring("u-alice", "constant-product-amm");
    expect(proctorNonContestChallenge.proctored).toBe(false);
    expect(proctorNonContestChallenge.blockCopyPaste).toBe(false);

    // 3. Fair teams: maxTeamSize=2 and one team per user
    const teamA = await createContestTeam("fair-sprint-2026", "u-alice", "Alpha Auditors");
    await joinContestTeam("fair-sprint-2026", "u-bob", teamA.id);
    // Alice cannot create or join a second team
    await expect(
      createContestTeam("fair-sprint-2026", "u-alice", "Side Squad")
    ).rejects.toThrow(/already on a team/i);
    // Charlie cannot join Alpha Auditors because maxTeamSize = 2
    await expect(
      joinContestTeam("fair-sprint-2026", "u-charlie", teamA.id)
    ).rejects.toThrow(/maximum size/i);

    const sharedSolution = `
      contract ReentrancyGuardImpl {
        bool internal entered;
        mapping(address => uint256) public ledger;
        function depositEth() external payable {
          require(msg.value > 0, "EMPTY");
          ledger[msg.sender] += msg.value;
        }
        function pullEth(uint256 amt) external {
          require(!entered, "LOCKED");
          entered = true;
          require(ledger[msg.sender] >= amt, "LOW");
          ledger[msg.sender] -= amt;
          (bool ok, ) = payable(msg.sender).call{value: amt}("");
          require(ok, "FAIL");
          entered = false;
        }
      }
    `;

    // 4. Both teammates Alice and Bob pass reentrancy-vault-defense (and only this challenge in-window).
    //    Team score must count BEST-PER-CHALLENGE (100), NOT double-count (200), and pre-contest solve stays 0!
    //    Also teammates Alice & Bob must NOT trigger a plagiarism flag against each other!
    const tAlice = new Date(now - 20 * 60 * 1000).toISOString();
    const tBob = new Date(now - 10 * 60 * 1000).toISOString();
    const tCharlie = new Date(now - 5 * 60 * 1000).toISOString();

    await saveEvaluatedSubmission(
      makeSub({
        id: "sub-alice-live",
        userId: "u-alice",
        challengeSlug: "reentrancy-vault-defense",
        score: 100,
        passed: true,
        createdAt: tAlice,
        code: sharedSolution,
      }),
      { isSecurityMission: true, unlockPolicy: "on_pass" }
    );
    await saveEvaluatedSubmission(
      makeSub({
        id: "sub-bob-live",
        userId: "u-bob",
        challengeSlug: "reentrancy-vault-defense",
        score: 100,
        passed: true,
        createdAt: tBob,
        code: sharedSolution,
      }),
      { isSecurityMission: true, unlockPolicy: "on_pass" }
    );

    // 5. Charlie (solo, outside Alpha Auditors) submits an identifier-renamed clone of Alice's code
    //    along with blocked paste/bulk-insert integrity telemetry!
    const charlieClone = sharedSolution
      .replace(/entered/g, "reentrantLock")
      .replace(/ledger/g, "balances")
      .replace(/pullEth/g, "withdrawFunds");
    const charlieSub = makeSub({
      id: "sub-charlie-clone",
      userId: "u-charlie",
      challengeSlug: "reentrancy-vault-defense",
      score: 100,
      passed: true,
      createdAt: tCharlie,
      code: charlieClone,
    });
    charlieSub.integrityTelemetry = {
      blockedClipboardAttempts: 4,
      blockedBulkInsertAttempts: 1,
    };
    await saveEvaluatedSubmission(
      charlieSub,
      { isSecurityMission: true, unlockPolicy: "on_pass" }
    );

    const beforeModDetails = await getContestDetailsAndStandings("fair-sprint-2026");
    expect(beforeModDetails).not.toBeNull();
    // Alice's pre-contest erc20-token-vault did NOT leak in: score is 100, NOT 200
    expect(beforeModDetails!.standings.find((s) => s.username === "alice_fair")?.totalScore).toBe(100);
    // Team score is best-per-challenge (100), NOT 200 despite 2 members both scoring 100
    expect(beforeModDetails!.teams[0]!.teamScore).toBe(100);

    // Organizer checks integrity report: Alice<->Charlie and/or Bob<->Charlie flagged, NEVER Alice<->Bob!
    const report = await getContestIntegrityReport("fair-sprint-2026", "org-1", false);
    expect(report.pendingCount).toBeGreaterThanOrEqual(1);
    expect(report.clipboardAlertCount).toBe(1);
    expect(report.clipboardAlerts[0]?.username).toBe("charlie_copy");
    expect(
      report.flags.some(
        (f) =>
          (f.userAUsername === "alice_fair" && f.userBUsername === "bob_fair") ||
          (f.userAUsername === "bob_fair" && f.userBUsername === "alice_fair")
      )
    ).toBe(false);

    const charlieFlag = report.flags.find((f) => f.userBUsername === "charlie_copy");
    expect(charlieFlag).toBeDefined();
    expect(charlieFlag!.similarityPercent).toBe(100);

    // Organizer confirms plagiarism and disqualifies later submitter (Charlie)
    const afterReview = await reviewContestPlagiarismFlag({
      contestSlug: "fair-sprint-2026",
      flagId: charlieFlag!.id,
      actorId: "org-1",
      isPlatformAdmin: false,
      decision: "confirmed_plagiarism",
      disqualifyTarget: "later_submitter",
    });
    expect(afterReview.disqualifiedCount).toBe(1);
    expect(afterReview.disqualifications[0]?.username).toBe("charlie_copy");

    const finalDetails = await getContestDetailsAndStandings("fair-sprint-2026");
    const charlieStanding = finalDetails!.standings.find((s) => s.username === "charlie_copy");
    expect(charlieStanding?.disqualified).toBe(true);
    expect(charlieStanding?.totalScore).toBe(0);
    // Alice stays cleanly on top with valid score
    expect(finalDetails!.standings[0]?.username).toBe("alice_fair");
    expect(finalDetails!.standings[0]?.totalScore).toBe(100);
  });

  it("computes fair ICPC penalty minutes and team best-per-challenge utility accurately", () => {
    const start = "2026-12-11T10:00:00.000Z";
    const solvedAt = "2026-12-11T10:35:15.000Z";
    // 35 elapsed minutes + 2 wrong attempts * 20 = 75 minutes
    expect(computeIcpcPenaltyMinutes(start, solvedAt, 2)).toBe(75);
    expect(computeIcpcPenaltyMinutes(start, undefined, 4)).toBe(0);

    const teamTotal = computeFairTeamScore(
      [
        new Map([
          ["c1", 100],
          ["c2", 40],
        ]),
        new Map([
          ["c1", 100],
          ["c2", 95],
          ["c3", 80],
        ]),
      ],
      ["c1", "c2", "c3"]
    );
    expect(teamTotal).toBe(275);
  });
});
