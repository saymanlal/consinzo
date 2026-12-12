import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-admin-p3-"));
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
import {
  GET as competitionsGet,
  POST as competitionsPost,
} from "@/app/api/v1/admin/competitions/route";
import { GET as securityGet, POST as securityPost } from "@/app/api/v1/admin/security/route";
import { createUserAccount, signSessionToken } from "../auth";
import { readDb, writeDb } from "../store";
import { recordSecurityEvent } from "./security";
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
      "user-agent": "vitest-admin-p3",
      "x-real-ip": "127.0.0.30",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const adminTokens = new Map<string, string>();
const adminSessionIds = new Map<string, string>();

async function provisionMfaSession(userId: string) {
  const { secret } = await startMfaEnrollment({ userId, accountName: userId });
  await confirmMfaEnrollment({ userId, code: generateTotpCode(secret) });
  const created = await createAdminSessionAfterMfa({
    userId,
    code: generateTotpCode(secret),
    ipAddress: "127.0.0.30",
    userAgent: "vitest",
  });
  adminTokens.set(userId, created.rawToken);
  adminSessionIds.set(userId, created.sessionId);
}

function actAs(userId: string | null) {
  sessionToken = userId
    ? signSessionToken({ userId, exp: Date.now() + 120_000 })
    : undefined;
  adminSessionToken = userId ? adminTokens.get(userId) : undefined;
}

describe("Phase 3: Security Dashboard, Alerts, Competitions, Organisations & Certificates", () => {
  const users: Record<string, string> = {};

  beforeAll(async () => {
    const roleList: RoleName[] = [
      "super_admin",
      "admin",
      "moderator",
      "organizer",
      "support",
      "content_manager",
      "user",
    ];
    for (const r of roleList) {
      const u = await createUserAccount({
        email: `${r}-p3@consinzo.test`,
        username: `${r}_p3`,
        displayName: r,
        password: "StrongPassword123!",
      });
      const dbInit = readDb();
      const rec = dbInit.users.find((x) => x.id === u.id);
      if (rec) rec.roles = [r];
      writeDb(dbInit);
      users[r] = u.id;
      if (r !== "user") {
        await provisionMfaSession(u.id);
      }
    }

    // Seed a contest, submissions, plagiarism flag, and security events
    const db = readDb();
    db.contests.push({
      slug: "p3-zk-cup",
      title: "P3 ZK Cup",
      description: "ZK security contest",
      contestType: "security",
      visibility: "public",
      status: "published",
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 86_400_000).toISOString(),
      challengeSlugs: ["erc20-basic"],
      organizerId: users.organizer!,
      registeredUserIds: [users.user!],
    });
    db.submissions.push(
      {
        id: "sub-p3-a",
        userId: users.user!,
        challengeSlug: "erc20-basic",
        executionMode: "remote-actions",
        runnerName: "EvmRunner",
        compilerVersion: "0.8.24",
        status: "passed",
        compiled: true,
        passed: true,
        score: 100,
        maxPoints: 100,
        scoringBreakdown: {},
        publicTests: [],
        durationMs: 120,
        sanitizedLogs: [],
        submittedFiles: [{ path: "A.sol", content: "contract A { uint x = 1; }" }],
        createdAt: new Date().toISOString(),
      },
      {
        id: "sub-p3-b",
        userId: users.support!,
        challengeSlug: "erc20-basic",
        executionMode: "remote-actions",
        runnerName: "EvmRunner",
        compilerVersion: "0.8.24",
        status: "passed",
        compiled: true,
        passed: true,
        score: 100,
        maxPoints: 100,
        scoringBreakdown: {},
        publicTests: [],
        durationMs: 130,
        sanitizedLogs: [],
        submittedFiles: [{ path: "B.sol", content: "contract B { uint x = 1; }" }],
        createdAt: new Date().toISOString(),
      }
    );
    db.contestPlagiarismFlags.push({
      id: "flag-p3-1",
      contestSlug: "p3-zk-cup",
      challengeSlug: "erc20-basic",
      userAId: users.user!,
      userBId: users.support!,
      submissionAId: "sub-p3-a",
      submissionBId: "sub-p3-b",
      similarityPercent: 96,
      exactNormalizedMatch: false,
      sharedHashes: 12,
      severity: "critical",
      status: "pending_review",
      reason: "High AST similarity",
      createdAt: new Date().toISOString(),
    });
    writeDb(db);

    await recordSecurityEvent({
      eventType: "login_failure",
      ipAddress: "203.0.113.77",
      userId: users.user!,
      path: "/api/v1/auth/login",
      statusCode: 401,
    });
    await recordSecurityEvent({
      eventType: "sandbox_violation",
      ipAddress: "203.0.113.77",
      path: "/api/v1/execution/compile",
      statusCode: 403,
    });
  });

  afterAll(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("refuses every non-permitted role on security and competitions endpoints", async () => {
    // Security: support & organizer cannot read; moderator & admin can read but NOT act (security:act is super_admin)
    actAs(users.support!);
    expect((await securityGet(jsonReq("/api/v1/admin/security", "GET"))).status).toBe(403);

    actAs(users.moderator!);
    expect((await securityGet(jsonReq("/api/v1/admin/security", "GET"))).status).toBe(200);
    expect(
      (
        await securityPost(
          jsonReq("/api/v1/admin/security", "POST", {
            action: "block_ip",
            ipCidr: "203.0.113.77",
            reason: "Not allowed for moderator",
          })
        )
      ).status
    ).toBe(403);

    actAs(users.admin!);
    expect(
      (
        await securityPost(
          jsonReq("/api/v1/admin/security", "POST", {
            action: "block_ip",
            ipCidr: "203.0.113.77",
            reason: "Not allowed for admin",
          })
        )
      ).status
    ).toBe(403);

    // Competitions: content_manager & user cannot read; organizer cannot manage organisations
    actAs(users.content_manager!);
    expect((await competitionsGet(jsonReq("/api/v1/admin/competitions", "GET"))).status).toBe(403);

    actAs(users.organizer!);
    expect((await competitionsGet(jsonReq("/api/v1/admin/competitions", "GET"))).status).toBe(200);
    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "organisation",
            mode: "create",
            slug: "blocked-org",
            name: "Blocked Org",
          })
        )
      ).status
    ).toBe(403);
  });

  it("supports security dashboard, IP blocking, session revocation, account locking, and alerts", async () => {
    actAs(users.super_admin!);

    const dashRes = await securityGet(jsonReq("/api/v1/admin/security?days=7", "GET"));
    expect(dashRes.status).toBe(200);
    const dash = await dashRes.json();
    expect(dash.totalEvents).toBeGreaterThanOrEqual(2);
    expect(dash.topOffendingIps[0].ip).toBe("203.0.113.77");

    // Block & unblock IP
    const blk = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "block_ip",
        ipCidr: "203.0.113.77",
        reason: "Sandbox escape & brute force",
      })
    );
    expect(blk.status).toBe(200);

    const unblk = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "unblock_ip",
        ipCidr: "203.0.113.77",
      })
    );
    expect(unblk.status).toBe(200);

    // Lock user account
    const lock = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "lock_account",
        userId: users.user!,
        reason: "Compromised credentials",
      })
    );
    expect(lock.status).toBe(200);

    // Save alert rule & trigger test alert
    const rule = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "upsert_alert_rule",
        eventType: "sandbox_escape",
        threshold: 3,
        windowMinutes: 10,
        channel: "webhook",
        target: "https://hooks.consinzo.internal/sec",
        enabled: true,
      })
    );
    expect(rule.status).toBe(200);

    const alert = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "test_alert",
        eventType: "sandbox_escape",
        summary: "Test alert fired",
      })
    );
    expect(alert.status).toBe(200);

    // Revoke support's admin session
    const rev = await securityPost(
      jsonReq("/api/v1/admin/security", "POST", {
        action: "revoke_session",
        sessionId: adminSessionIds.get(users.support!)!,
      })
    );
    expect(rev.status).toBe(200);
  });

  it("supports competitions, leaderboard freeze/correction, plagiarism review, organisations, and certificates", async () => {
    actAs(users.admin!);

    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "competition",
            slug: "p3-zk-cup",
            action: "approve",
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "competition",
            slug: "p3-zk-cup",
            action: "freeze_leaderboard",
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "correct_score",
            contestSlug: "p3-zk-cup",
            userId: users.user!,
            newScore: 250,
            reason: "Manual re-score",
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "plagiarism_review",
            flagId: "flag-p3-1",
            status: "confirmed_plagiarism",
            appealStatus: "rejected",
            reviewerNotes: "Confirmed identical logic",
          })
        )
      ).status
    ).toBe(200);

    // Organisation create & verify
    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "organisation",
            mode: "create",
            slug: "eth-builders",
            name: "ETH Builders",
            contactEmail: "team@ethbuilders.org",
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await competitionsPost(
          jsonReq("/api/v1/admin/competitions", "POST", {
            type: "organisation",
            mode: "verify",
            slug: "eth-builders",
            verified: true,
          })
        )
      ).status
    ).toBe(200);

    // Certificate issue, verify, revoke, verify again
    const issueRes = await competitionsPost(
      jsonReq("/api/v1/admin/competitions", "POST", {
        type: "certificate",
        mode: "issue",
        userId: users.user!,
        title: "P3 ZK Cup Winner",
        courseOrContestSlug: "p3-zk-cup",
      })
    );
    expect(issueRes.status).toBe(200);
    const { certificateCode } = await issueRes.json();
    expect(certificateCode).toMatch(/^CERT-/);

    const ver1 = await competitionsPost(
      jsonReq("/api/v1/admin/competitions", "POST", {
        type: "certificate",
        mode: "verify",
        certificateCode,
      })
    );
    expect((await ver1.json()).valid).toBe(true);

    const revRes = await competitionsPost(
      jsonReq("/api/v1/admin/competitions", "POST", {
        type: "certificate",
        mode: "revoke",
        certificateCode,
        reason: "Disqualified after audit",
      })
    );
    expect(revRes.status).toBe(200);

    const ver2 = await competitionsPost(
      jsonReq("/api/v1/admin/competitions", "POST", {
        type: "certificate",
        mode: "verify",
        certificateCode,
      })
    );
    expect((await ver2.json()).valid).toBe(false);
  });
});
