import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-test-db-"));
process.env.CONSINZO_DATA_DIR = tmpDataDir;
process.env.CONSINZO_AUTH_SECRET = "test-secret-0123456789abcdef0123456789";

let currentMockUserId: string | null = null;
let currentVisitorCookie: string | null = null;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name === "consinzo_session" && currentMockUserId) {
        return { value: currentMockUserId };
      }
      if (name === "consinzo_visitor" && currentVisitorCookie) {
        return { value: currentVisitorCookie };
      }
      return undefined;
    },
  }),
}));

import { createUserAccount, signSessionToken } from "./auth";
import { getPublicChallengeBySlug } from "./challenges";
import {
  createContestTeam,
  getContestDetailsAndStandings,
  getLeaderboardEntries,
  getPublicDeveloperPortfolio,
  joinContestTeam,
  registerUserForContest,
} from "./data-adapter";
import { executeAndScoreSubmission } from "./evaluation-service";
import { readDb, writeDb } from "./store";
import { PATCH as patchAccount } from "../app/api/v1/account/route";
import { GET as getAdminOverview } from "../app/api/v1/admin/overview/route";
import { GET as getSolution } from "../app/api/v1/challenges/[slug]/solution/route";
import { PATCH as patchProfile } from "../app/api/v1/profiles/route";
import { GET as searchProfilesRoute } from "../app/api/v1/profiles/search/route";
import { POST as toggleFollowRoute } from "../app/api/v1/profiles/[username]/follow/route";
import { POST as toggleReactionRoute } from "../app/api/v1/profiles/[username]/reactions/route";
import { GET as getSubmissions } from "../app/api/v1/submissions/route";

describe("CONSINZO Phase 1 Security, Authorization & ERC-20 Workflow", () => {
  let aliceId = "";
  let bobId = "";

  beforeAll(() => {
    const alice = createUserAccount({
      email: "alice@consinzo.test",
      username: "alice_dev",
      displayName: "Alice Dev",
      password: "StrongPassword123!",
    });
    const bob = createUserAccount({
      email: "bob@consinzo.test",
      username: "bob_dev",
      displayName: "Bob Dev",
      password: "StrongPassword123!",
    });
    aliceId = alice.id;
    bobId = bob.id;
  });

  afterAll(() => {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  });

  it("1. Rejects anonymous access to private submissions, solutions, and admin endpoints", async () => {
    currentMockUserId = null;

    const subRes = await getSubmissions(new Request("http://localhost/api/v1/submissions"));
    expect(subRes.status).toBe(401);

    const solRes = await getSolution(new Request("http://localhost/api/v1/challenges/erc20-token-vault/solution"), {
      params: Promise.resolve({ slug: "erc20-token-vault" }),
    });
    expect(solRes.status).toBe(401);

    const adminRes = await getAdminOverview();
    expect(adminRes.status).toBe(401);
  });

  it("2. Rejects non-admin users from admin endpoints (403 Forbidden)", async () => {
    currentMockUserId = signSessionToken({ userId: aliceId, exp: Date.now() + 60_000 });
    const adminRes = await getAdminOverview();
    expect(adminRes.status).toBe(403);
  });

  it("3. Never exposes hidden tests or reference solutions on PublicChallengeView", () => {
    const pub = getPublicChallengeBySlug("erc20-token-vault");
    expect(pub).not.toBeNull();
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain("testHiddenInfiniteAllowanceNotDecremented");
    expect(serialized).not.toContain("testHiddenNonOwnerCannotMint");
    expect(pub?.hasHiddenTests).toBe(true);
  });

  it("4. Prevents users from mutating their own scores via profile PATCH", async () => {
    currentMockUserId = signSessionToken({ userId: aliceId, exp: Date.now() + 60_000 });
    const req = new Request("http://localhost/api/v1/profiles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Alice Updated",
        bio: "Solidity auditor & protocol engineer",
        city: "Bengaluru",
        country: "India",
        xUrl: "https://x.com/alice_dev",
        linkedinUrl: "https://www.linkedin.com/in/alice-dev",
        avatarUrl: "preset:eth-diamond",
        handleExtension: ".eth",
        totalPoints: 999999,
        challengesCompleted: 500,
      }),
    });
    const res = await patchProfile(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.profile.displayName).toBe("Alice Updated");
    expect(json.profile.city).toBe("Bengaluru");
    expect(json.profile.country).toBe("India");
    expect(json.profile.xUrl).toBe("https://x.com/alice_dev");
    expect(json.profile.linkedinUrl).toBe("https://www.linkedin.com/in/alice-dev");
    expect(json.profile.avatarUrl).toBe("preset:eth-diamond");
    expect(json.profile.handleExtension).toBe(".eth");
    expect(json.profile.totalPoints).toBe(0);
    expect(json.profile.challengesCompleted).toBe(0);
  });

  it("5. Runs complete ERC-20 workflow: starter fails, reference passes public+hidden, unlocks solution & awards achievement", async () => {
    currentMockUserId = signSessionToken({ userId: aliceId, exp: Date.now() + 60_000 });

    // Reference solution still locked before passing
    const lockedRes = await getSolution(
      new Request("http://localhost/api/v1/challenges/erc20-token-vault/solution"),
      { params: Promise.resolve({ slug: "erc20-token-vault" }) }
    );
    expect(lockedRes.status).toBe(403);

    // 1) Submit unedited starter -> fails public & hidden tests
    const challenge = getPublicChallengeBySlug("erc20-token-vault")!;
    const failSub = await executeAndScoreSubmission({
      userId: aliceId,
      challengeSlug: "erc20-token-vault",
      mode: "local-cli",
      files: challenge.starterFiles.map((f) => ({ path: f.path, content: f.content })),
    });
    expect(failSub.compiled).toBe(true);
    expect(failSub.passed).toBe(false);
    expect(failSub.score).toBeLessThan(100);

    // 2) Submit genuine ERC-20 solution (even if user tries to tamper with test/ files, server strips them!)
    const validSolCode = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "../../content/challenges/erc20-token-vault/solution/reference/ConsinzoToken.sol"
      ),
      "utf8"
    );
    const passSub = await executeAndScoreSubmission({
      userId: aliceId,
      challengeSlug: "erc20-token-vault",
      mode: "local-cli",
      files: [
        { path: "src/ConsinzoToken.sol", content: validSolCode },
        { path: "test/ConsinzoToken.t.sol", content: "// tampered empty test ignored by server" },
      ],
    });

    expect(passSub.compiled).toBe(true);
    expect(passSub.passed).toBe(true);
    expect(passSub.score).toBe(100);
    expect(passSub.hiddenSummary?.evaluated).toBe(true);
    expect(passSub.hiddenSummary?.passed).toBe(4);
    expect(passSub.hiddenSummary?.total).toBe(4);

    // Solution is now unlocked for Alice
    const unlockedRes = await getSolution(
      new Request("http://localhost/api/v1/challenges/erc20-token-vault/solution"),
      { params: Promise.resolve({ slug: "erc20-token-vault" }) }
    );
    expect(unlockedRes.status).toBe(200);

    // Bob cannot see Alice's private submissions
    currentMockUserId = signSessionToken({ userId: bobId, exp: Date.now() + 60_000 });
    const bobSubsRes = await getSubmissions(new Request("http://localhost/api/v1/submissions"));
    const bobSubsJson = await bobSubsRes.json();
    expect(bobSubsJson.submissions).toHaveLength(0);

    // Alice earned server-verified points and first-verified-pass achievement
    const db = readDb();
    const alice = db.users.find((u) => u.id === aliceId)!;
    expect(alice.totalPoints).toBe(100);
    expect(alice.challengesCompleted).toBe(1);
    expect(
      db.achievements.some((a) => a.userId === aliceId && a.achievementId === "first-verified-pass")
    ).toBe(true);
  });

  it("6. Enforces hourly submission quota", async () => {
    const db = readDb();
    for (let i = 0; i < 20; i++) {
      db.submissions.push({
        id: `quota-${i}`,
        userId: bobId,
        challengeSlug: "erc20-token-vault",
        executionMode: "local-cli",
        runnerName: "solc-ethereumjs-evm",
        compilerVersion: "0.8.28",
        status: "failed",
        compiled: true,
        score: 0,
        maxPoints: 100,
        passed: false,
        durationMs: 10,
        scoringBreakdown: {},
        publicTests: [],
        sanitizedLogs: [],
        createdAt: new Date().toISOString(),
      });
    }
    writeDb(db);

    const challenge = getPublicChallengeBySlug("erc20-token-vault")!;
    await expect(
      executeAndScoreSubmission({
        userId: bobId,
        challengeSlug: "erc20-token-vault",
        mode: "local-cli",
        files: challenge.starterFiles.map((f) => ({ path: f.path, content: f.content })),
      })
    ).rejects.toThrow(/quota|limit/i);
  });

  it("7. Supports Phase 3 competition teams, live contest scoring, multi-category leaderboards, and public portfolios", async () => {
    // Register Alice and Bob in the seeded contest and form a team
    await registerUserForContest("evm-security-sprint-01", aliceId);
    const team = await createContestTeam("evm-security-sprint-01", aliceId, "ZeroDay Collective");
    await joinContestTeam("evm-security-sprint-01", bobId, team.id);

    // Alice passes a second challenge included in the contest (reentrancy-vault-defense)
    const patchedVault = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "../../content/challenges/reentrancy-vault-defense/solution/reference/VulnerableVault.sol"
      ),
      "utf8"
    );
    const sub = await executeAndScoreSubmission({
      userId: aliceId,
      challengeSlug: "reentrancy-vault-defense",
      mode: "local-cli",
      files: [{ path: "src/VulnerableVault.sol", content: patchedVault }],
    });
    expect(sub.passed).toBe(true);

    const details = await getContestDetailsAndStandings("evm-security-sprint-01");
    expect(details).not.toBeNull();
    expect(details!.teams).toHaveLength(1);
    expect(details!.teams[0]!.members).toHaveLength(2);
    expect(details!.teams[0]!.teamScore).toBeGreaterThanOrEqual(150);
    expect(details!.standings.some((s) => s.username === "alice_dev" && s.totalScore >= 150)).toBe(true);

    const secLeaderboard = await getLeaderboardEntries("security");
    expect(secLeaderboard[0]?.username).toBe("alice_dev");
    expect(secLeaderboard[0]?.securityMissionsCompleted).toBeGreaterThanOrEqual(1);

    const portfolio = await getPublicDeveloperPortfolio("alice_dev");
    expect(portfolio).not.toBeNull();
    expect(portfolio!.city).toBe("Bengaluru");
    expect(portfolio!.country).toBe("India");
    expect(portfolio!.xUrl).toBe("https://x.com/alice_dev");
    expect(portfolio!.linkedinUrl).toBe("https://www.linkedin.com/in/alice-dev");
    expect(portfolio!.avatarUrl).toBe("preset:eth-diamond");
    expect(portfolio!.handleExtension).toBe(".eth");
    expect(portfolio!.completedChallenges.some((c) => c.slug === "erc20-token-vault")).toBe(true);
    expect(portfolio!.completedChallenges.some((c) => c.slug === "reentrancy-vault-defense")).toBe(true);
    expect(portfolio!.achievements.some((a) => a.achievementId === "contest-competitor")).toBe(true);
    // Public portfolio must never leak email
    expect(JSON.stringify(portfolio)).not.toContain("alice@consinzo.test");
  });

  it("8. Executes and scores NEAR TypeScript challenges via NearRunner", async () => {
    const refCounter = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "../../content/challenges/near-counter-contract/solution/reference/Counter.ts"
      ),
      "utf8"
    );

    const sub = await executeAndScoreSubmission({
      userId: aliceId,
      challengeSlug: "near-counter-contract",
      mode: "local-cli",
      files: [{ path: "src/Counter.ts", content: refCounter }],
    });

    expect(sub.runnerName).toBe("near-ts-vm");
    expect(sub.compiled).toBe(true);
    expect(sub.passed).toBe(true);
    expect(sub.score).toBe(100);
    expect(sub.hiddenSummary?.evaluated).toBe(true);
    expect(sub.hiddenSummary?.passed).toBe(2);
  });

  it("9. Updates connected email, GitHub, EVM wallet, and password via /api/v1/account", async () => {
    currentMockUserId = signSessionToken({ userId: bobId, exp: Date.now() + 60_000 });

    // Reject duplicate email belonging to Alice
    const dupEmailRes = await patchAccount(
      new Request("http://localhost/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_email", email: "alice@consinzo.test" }),
      })
    );
    expect(dupEmailRes.status).toBe(409);

    // Update Bob's GitHub & wallet
    const ghRes = await patchAccount(
      new Request("http://localhost/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_github", github: "@bobbuilder" }),
      })
    );
    expect(ghRes.status).toBe(200);
    const ghJson = await ghRes.json();
    expect(ghJson.githubUrl).toBe("https://github.com/bobbuilder");

    const linkRes = await patchAccount(
      new Request("http://localhost/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "link_wallet",
          address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
        }),
      })
    );
    expect(linkRes.status).toBe(200);
    const linkJson = await linkRes.json();
    expect(linkJson.walletAddress).toBe("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");

    const unlinkRes = await patchAccount(
      new Request("http://localhost/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlink_wallet" }),
      })
    );
    expect(unlinkRes.status).toBe(200);
    const unlinkJson = await unlinkRes.json();
    expect(unlinkJson.walletAddress).toBeNull();
  });

  it("10. Searches profiles by handle, name, and 0x address; toggles follow & visitor reactions", async () => {
    // Link unique address to Alice so search by 0x address locates her
    currentMockUserId = signSessionToken({ userId: aliceId, exp: Date.now() + 60_000 });
    await patchAccount(
      new Request("http://localhost/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "link_wallet",
          address: "0x999999999999999999999999999999999999aAaA",
        }),
      })
    );

    await patchProfile(
      new Request("http://localhost/api/v1/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handleExtension: ".dev" }),
      })
    );

    const searchHandleRes = await searchProfilesRoute(
      new Request("http://localhost/api/v1/profiles/search?q=alice_dev.dev")
    );
    expect(searchHandleRes.status).toBe(200);
    const searchHandleJson = await searchHandleRes.json();
    expect(searchHandleJson.profiles[0]?.username).toBe("alice_dev");

    const searchPartialRes = await searchProfilesRoute(
      new Request("http://localhost/api/v1/profiles/search?q=ali")
    );
    expect(searchPartialRes.status).toBe(200);
    const searchPartialJson = await searchPartialRes.json();
    expect(searchPartialJson.profiles[0]?.username).toBe("alice_dev");

    // Typo + extension query and .dev-when-extension-empty compatibility
    const searchTypoExtRes = await searchProfilesRoute(
      new Request("http://localhost/api/v1/profiles/search?q=alcie_dv.dev")
    );
    expect(searchTypoExtRes.status).toBe(200);
    const searchTypoExtJson = await searchTypoExtRes.json();
    expect(searchTypoExtJson.profiles[0]?.username).toBe("alice_dev");

    const searchAddrRes = await searchProfilesRoute(
      new Request(
        "http://localhost/api/v1/profiles/search?q=0x999999999999999999999999999999999999aaaa"
      )
    );
    expect(searchAddrRes.status).toBe(200);
    const searchAddrJson = await searchAddrRes.json();
    expect(searchAddrJson.profiles[0]?.username).toBe("alice_dev");

    // Bob follows Alice via /api/v1/profiles/alice_dev/follow
    currentMockUserId = signSessionToken({ userId: bobId, exp: Date.now() + 60_000 });
    const followRes = await toggleFollowRoute(
      new Request("http://localhost/api/v1/profiles/alice_dev/follow", { method: "POST" }),
      { params: Promise.resolve({ username: "alice_dev" }) }
    );
    expect(followRes.status).toBe(200);
    const followJson = await followRes.json();
    expect(followJson.isFollowing).toBe(true);
    expect(followJson.followersCount).toBe(1);

    // Public anonymous visitor reacts to Alice with fire and heart (sets visitor cookie if absent)
    currentMockUserId = null;
    currentVisitorCookie = "visitor-test-uuid-1234";
    const reactFire = await toggleReactionRoute(
      new Request("http://localhost/api/v1/profiles/alice_dev/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: "fire" }),
      }),
      { params: Promise.resolve({ username: "alice_dev" }) }
    );
    expect(reactFire.status).toBe(200);
    const reactJson = await reactFire.json();
    expect(reactJson.reactions.counts.fire).toBe(1);
    expect(reactJson.reactions.viewerReactions).toContain("fire");

    // Toggle off
    const unreactFire = await toggleReactionRoute(
      new Request("http://localhost/api/v1/profiles/alice_dev/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: "fire" }),
      }),
      { params: Promise.resolve({ username: "alice_dev" }) }
    );
    const unreactJson = await unreactFire.json();
    expect(unreactJson.reactions.counts.fire).toBe(0);
  });
});
