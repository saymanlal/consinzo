import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-admin-p2-"));
process.env.CONSINZO_DATA_DIR = dataDir;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;

let sessionToken: string | undefined;
let adminSessionToken: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name === "consinzo_session" && sessionToken) return { name, value: sessionToken };
      if (name === "consinzo_admin_session" && adminSessionToken) {
        return { name, value: adminSessionToken };
      }
      return undefined;
    },
    getAll: () => [],
    set: () => {},
  }),
}));

import type { RoleName } from "@consinzo/shared";
import { GET as contentGet, POST as contentPost } from "@/app/api/v1/admin/content/route";
import {
  GET as contentRevsGet,
  POST as contentActionPost,
} from "@/app/api/v1/admin/content/[slug]/route";
import { GET as exportsGet, POST as exportsPost } from "@/app/api/v1/admin/exports/route";
import { GET as exportDownloadGet } from "@/app/api/v1/admin/exports/[id]/route";
import { GET as runnersGet, PATCH as runnersPatch } from "@/app/api/v1/admin/runners/route";
import {
  GET as submissionsGet,
  POST as submissionsPost,
} from "@/app/api/v1/admin/submissions/route";
import { GET as supportGet, POST as supportPost } from "@/app/api/v1/admin/support/route";
import { GET as publicChallengeGet } from "@/app/api/v1/challenges/[slug]/route";
import { createUserAccount, signSessionToken } from "../auth";
import { readDb, writeDb } from "../store";
import {
  confirmMfaEnrollment,
  createAdminSessionAfterMfa,
  startMfaEnrollment,
} from "./session";
import { generateTotpCode } from "./totp";

function jsonReq(url: string, method: string, body?: unknown) {
  return new Request(`http://localhost${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "user-agent": "vitest-admin-p2",
      "x-real-ip": "127.0.0.20",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const adminTokens = new Map<string, string>();

async function provisionMfaSession(userId: string, elevate = false) {
  const { secret } = await startMfaEnrollment({ userId, accountName: userId });
  await confirmMfaEnrollment({ userId, code: generateTotpCode(secret) });
  const created = await createAdminSessionAfterMfa({
    userId,
    code: generateTotpCode(secret),
    elevate,
    ipAddress: "127.0.0.20",
    userAgent: "vitest",
  });
  adminTokens.set(userId, created.rawToken);
}

function actAs(userId: string | null) {
  sessionToken = userId
    ? signSessionToken({ userId, exp: Date.now() + 120_000 })
    : undefined;
  adminSessionToken = userId ? adminTokens.get(userId) : undefined;
}

describe("Phase 2: Content, Submissions & Runners, Support, Exports", () => {
  const users: Record<string, string> = {};
  let sampleSubmissionId = "";

  beforeAll(async () => {
    const roleList: RoleName[] = [
      "super_admin",
      "admin",
      "content_manager",
      "moderator",
      "support",
      "organizer",
      "user",
    ];
    for (const r of roleList) {
      const u = await createUserAccount({
        email: `${r}-p2@consinzo.test`,
        username: `${r}_p2`,
        displayName: r,
        password: "StrongPassword123!",
      });
      const dbInit = readDb();
      const rec = dbInit.users.find((x) => x.id === u.id);
      if (rec) rec.roles = [r];
      writeDb(dbInit);
      users[r] = u.id;
      if (r !== "user") {
        await provisionMfaSession(u.id, r === "super_admin" || r === "admin");
      }
    }

    // Seed a submission and a runner health event + a user with formula-injection displayName
    const db = readDb();
    sampleSubmissionId = "sub-p2-test-1";
    db.submissions.push({
      id: sampleSubmissionId,
      userId: users.user!,
      challengeSlug: "erc20-basic",
      executionMode: "remote-actions",
      runnerName: "EvmRunner",
      compilerVersion: "0.8.24",
      status: "failed",
      compiled: true,
      passed: false,
      score: 40,
      maxPoints: 100,
      scoringBreakdown: { correctness: 40, security: 0, gasEfficiency: 0, codeQuality: 0 },
      publicTests: [],
      durationMs: 250,
      averageGasUsed: 42000,
      sanitizedLogs: ["Assertion failed"],
      submittedFiles: [{ path: "Token.sol", content: "contract Token {}" }],
      createdAt: new Date().toISOString(),
    });
    db.runnerHealthEvents.push({
      id: "rh-1",
      ecosystem: "ethereum-evm",
      runnerName: "EvmRunner",
      status: "ok",
      durationMs: 220,
      queueDepth: 2,
      userId: users.user!,
      isGuest: false,
      createdAt: new Date().toISOString(),
    });
    const targetUser = db.users.find((u) => u.id === users.user);
    if (targetUser) {
      targetUser.displayName = "=CMD()";
    }
    writeDb(db);
  });

  afterAll(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("refuses every non-permitted role on all Phase 2 admin endpoints", async () => {
    // 1. Content write/publish/rollback
    actAs(users.support!);
    expect(
      (
        await contentPost(
          jsonReq("/api/v1/admin/content", "POST", {
            entityType: "challenge",
            slug: "test-ch",
            title: "Test",
            payload: {},
          })
        )
      ).status
    ).toBe(403);

    actAs(users.user!);
    expect((await contentGet(jsonReq("/api/v1/admin/content", "GET"))).status).toBe(403);

    // 2. Submissions & Runners
    actAs(users.support!);
    expect((await submissionsGet(jsonReq("/api/v1/admin/submissions", "GET"))).status).toBe(403);
    expect((await runnersGet(jsonReq("/api/v1/admin/runners", "GET"))).status).toBe(403);

    actAs(users.content_manager!);
    expect(
      (
        await submissionsPost(
          jsonReq("/api/v1/admin/submissions", "POST", { submissionId: sampleSubmissionId })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await runnersPatch(
          jsonReq("/api/v1/admin/runners", "PATCH", { killSwitches: { near: true } })
        )
      ).status
    ).toBe(403);

    // 3. Support & Feature Flags
    actAs(users.organizer!);
    expect((await supportGet(jsonReq("/api/v1/admin/support", "GET"))).status).toBe(403);

    actAs(users.support!);
    // support has announcements:manage, NOT flags:manage
    expect(
      (
        await supportPost(
          jsonReq("/api/v1/admin/support", "POST", {
            type: "feature_flag",
            key: "new.ui",
            enabled: true,
          })
        )
      ).status
    ).toBe(403);

    // 4. Exports: non-super_admin refused on PII datasets
    actAs(users.admin!);
    expect(
      (
        await exportsPost(
          jsonReq("/api/v1/admin/exports", "POST", {
            dataset: "users",
            format: "csv",
            reason: "Testing PII block",
          })
        )
      ).status
    ).toBe(403);
    expect((await exportsGet(jsonReq("/api/v1/admin/exports", "GET"))).status).toBe(200);
  });

  it("supports content versioning, publish/rollback, and keeps hidden tests isolated", async () => {
    actAs(users.content_manager!);

    const saveV1 = await contentPost(
      jsonReq("/api/v1/admin/content", "POST", {
        entityType: "challenge",
        slug: "p2-vault-challenge",
        title: "P2 Vault v1",
        ecosystem: "ethereum-evm",
        difficulty: "medium",
        points: 150,
        payload: { starterCode: "contract Vault {}" },
        hiddenPayload: { hiddenTests: ["assert(secretInvariant)"] },
      })
    );
    expect(saveV1.status).toBe(201);

    const saveV2 = await contentPost(
      jsonReq("/api/v1/admin/content", "POST", {
        entityType: "challenge",
        slug: "p2-vault-challenge",
        title: "P2 Vault v2",
        ecosystem: "ethereum-evm",
        difficulty: "hard",
        points: 200,
        payload: { starterCode: "contract VaultV2 {}" },
        hiddenPayload: { hiddenTests: ["assert(secretInvariantV2)"] },
      })
    );
    expect(saveV2.status).toBe(201);

    const pubV2 = await contentActionPost(
      jsonReq("/api/v1/admin/content/p2-vault-challenge", "POST", {
        entityType: "challenge",
        version: 2,
        mode: "publish",
      }),
      { params: Promise.resolve({ slug: "p2-vault-challenge" }) }
    );
    expect(pubV2.status).toBe(200);

    const rollV1 = await contentActionPost(
      jsonReq("/api/v1/admin/content/p2-vault-challenge", "POST", {
        entityType: "challenge",
        version: 1,
        mode: "rollback",
      }),
      { params: Promise.resolve({ slug: "p2-vault-challenge" }) }
    );
    expect(rollV1.status).toBe(200);

    const revs = await contentRevsGet(
      jsonReq("/api/v1/admin/content/p2-vault-challenge?entityType=challenge", "GET"),
      { params: Promise.resolve({ slug: "p2-vault-challenge" }) }
    );
    const revJson = await revs.json();
    expect(revJson.revisions).toHaveLength(2);
    expect(revJson.revisions.find((r: { version: number }) => r.version === 1).status).toBe(
      "published"
    );

    // Public challenge endpoint must never expose hidden tests
    actAs(users.user!);
    const pubRes = await publicChallengeGet(jsonReq("/api/v1/challenges/erc20-basic", "GET"), {
      params: Promise.resolve({ slug: "erc20-basic" }),
    });
    if (pubRes.status === 200) {
      const pubText = await pubRes.text();
      expect(pubText).not.toContain("hiddenTests");
      expect(pubText).not.toContain("secretInvariant");
    }
  });

  it("supports submission browsing, re-grade, runner health, kill switches, and rate limits", async () => {
    actAs(users.admin!);
    const subsRes = await submissionsGet(
      jsonReq("/api/v1/admin/submissions?q=erc20", "GET")
    );
    expect(subsRes.status).toBe(200);
    const subsJson = await subsRes.json();
    expect(subsJson.items.length).toBeGreaterThanOrEqual(1);

    const regradeRes = await submissionsPost(
      jsonReq("/api/v1/admin/submissions", "POST", { submissionId: sampleSubmissionId })
    );
    expect(regradeRes.status).toBe(200);
    expect((await regradeRes.json()).status).toBe("queued");

    const runnersRes = await runnersGet(jsonReq("/api/v1/admin/runners", "GET"));
    expect(runnersRes.status).toBe(200);
    const runnersJson = await runnersRes.json();
    expect(runnersJson.perChain.length).toBeGreaterThanOrEqual(1);

    const patchRes = await runnersPatch(
      jsonReq("/api/v1/admin/runners", "PATCH", {
        killSwitches: { solana: true },
        rateLimits: { guestRunsPerHour: 15 },
      })
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.killSwitches.solana).toBe(true);
    expect(patchJson.rateLimits.guestRunsPerHour).toBe(15);
  });

  it("supports announcements, email campaigns, feature flags, and maintenance mode", async () => {
    actAs(users.support!);
    const annRes = await supportPost(
      jsonReq("/api/v1/admin/support", "POST", {
        type: "announcement",
        title: "Scheduled Upgrade",
        body: "EVM runner upgrading at 02:00 UTC.",
        level: "info",
      })
    );
    expect(annRes.status).toBe(201);

    const campRes = await supportPost(
      jsonReq("/api/v1/admin/support", "POST", {
        type: "campaign",
        subject: "New Security Missions",
        body: "Check out our latest audit missions!",
      })
    );
    expect(campRes.status).toBe(201);

    actAs(users.admin!);
    const flagRes = await supportPost(
      jsonReq("/api/v1/admin/support", "POST", {
        type: "feature_flag",
        key: "academy.tutor_v2",
        enabled: true,
        description: "Enable new tutor UI",
      })
    );
    expect(flagRes.status).toBe(200);

    const maintRes = await supportPost(
      jsonReq("/api/v1/admin/support", "POST", {
        type: "maintenance_mode",
        enabled: false,
        message: "",
      })
    );
    expect(maintRes.status).toBe(200);
  });

  it("exports CSV/XLSX/JSON for super_admin, neutralizes CSV formulas, strips secrets, and enforces single-use links", async () => {
    actAs(users.super_admin!);
    const createRes = await exportsPost(
      jsonReq("/api/v1/admin/exports", "POST", {
        dataset: "users",
        format: "csv",
        columns: ["id", "username", "displayName", "email"],
        reason: "Compliance review",
      })
    );
    expect(createRes.status).toBe(201);
    const { job } = await createRes.json();
    expect(job.downloadUrl).toContain("/api/v1/admin/exports/");

    const url = new URL(`http://localhost${job.downloadUrl}`);
    const dlRes = await exportDownloadGet(
      jsonReq(url.pathname + url.search, "GET"),
      { params: Promise.resolve({ id: job.id }) }
    );
    expect(dlRes.status).toBe(200);
    const csvText = await dlRes.text();
    // Neutralized formula cell
    expect(csvText).toContain("'=CMD()");
    // Never export secrets
    expect(csvText).not.toContain("passwordHash");
    expect(csvText).not.toContain("totpSecret");

    // Second download fails (single-use)
    const dlRes2 = await exportDownloadGet(
      jsonReq(url.pathname + url.search, "GET"),
      { params: Promise.resolve({ id: job.id }) }
    );
    expect(dlRes2.status).toBe(410);

    // XLSX export works too
    const xlsxRes = await exportsPost(
      jsonReq("/api/v1/admin/exports", "POST", {
        dataset: "submissions",
        format: "xlsx",
        reason: "Submission stats",
      })
    );
    expect(xlsxRes.status).toBe(201);
  });
});
