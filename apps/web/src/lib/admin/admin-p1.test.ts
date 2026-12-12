import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-admin-p1-"));
process.env.CONSINZO_DATA_DIR = dataDir;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;

let sessionToken: string | undefined;
let adminSessionToken: string | undefined;
let impersonationToken: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name === "consinzo_session" && sessionToken) return { name, value: sessionToken };
      if (name === "consinzo_admin_session" && adminSessionToken) {
        return { name, value: adminSessionToken };
      }
      if (name === "consinzo_view_as" && impersonationToken) {
        return { name, value: impersonationToken };
      }
      return undefined;
    },
    getAll: () => [],
    set: () => {},
  }),
}));

import type { RoleName } from "@consinzo/shared";
import { GET as auditGet } from "@/app/api/v1/admin/audit-logs/route";
import { GET as challengesGet } from "@/app/api/v1/admin/challenges/route";
import { GET as inboxGet } from "@/app/api/v1/admin/inbox/route";
import { POST as mfaStart, PUT as mfaConfirm } from "@/app/api/v1/admin/mfa/enroll/route";
import { GET as overviewGet } from "@/app/api/v1/admin/overview/route";
import { POST as reauthPost } from "@/app/api/v1/admin/reauth/route";
import { POST as rolesPost } from "@/app/api/v1/admin/roles/route";
import { GET as sessionGet, POST as sessionPost } from "@/app/api/v1/admin/session/route";
import { GET as usersGet, POST as usersPost } from "@/app/api/v1/admin/users/route";
import {
  GET as userDetailGet,
  POST as userActionPost,
} from "@/app/api/v1/admin/users/[id]/route";
import { POST as impersonatePost } from "@/app/api/v1/admin/users/[id]/impersonate/route";
import { POST as analyticsPost } from "@/app/api/v1/analytics/event/route";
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
      "user-agent": "vitest-admin-p1",
      "x-real-ip": "127.0.0.10",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const mfaSecrets = new Map<string, string>();
const adminTokens = new Map<string, string>();

async function provisionMfaSession(userId: string, elevate = false) {
  const { secret } = await startMfaEnrollment({ userId, accountName: userId });
  mfaSecrets.set(userId, secret);
  await confirmMfaEnrollment({ userId, code: generateTotpCode(secret) });
  const created = await createAdminSessionAfterMfa({
    userId,
    code: generateTotpCode(secret),
    elevate,
    ipAddress: "127.0.0.10",
    userAgent: "vitest",
  });
  adminTokens.set(userId, created.rawToken);
  return created.rawToken;
}

function actAs(userId: string | null, useAdminSession = true) {
  sessionToken = userId
    ? signSessionToken({ userId, exp: Date.now() + 120_000 })
    : undefined;
  adminSessionToken = userId && useAdminSession ? adminTokens.get(userId) : undefined;
}

const accounts: Record<string, string> = {};

beforeAll(async () => {
  const roleDefs: Array<[string, RoleName[]]> = [
    ["user", ["user"]],
    ["organizer", ["organizer"]],
    ["support", ["support"]],
    ["moderator", ["moderator"]],
    ["content_manager", ["content_manager"]],
    ["admin", ["admin"]],
    ["super_admin", ["super_admin"]],
    ["mfa_pending_admin", ["admin"]],
  ];

  for (const [key, roles] of roleDefs) {
    const u = createUserAccount({
      email: `${key}@consinzo.test`,
      username: `u_${key}`,
      displayName: key,
      password: "Password!123",
    });
    const db = readDb();
    db.users.find((x) => x.id === u.id)!.roles = roles;
    writeDb(db);
    accounts[key] = u.id;
    if (key !== "user" && key !== "mfa_pending_admin") {
      await provisionMfaSession(u.id, key === "super_admin");
    }
  }
});

afterAll(() => {
  fs.rmSync(dataDir, { recursive: true, force: true });
});

describe("Phase 1: RBAC, Mandatory MFA, Short Sessions & Re-auth", () => {
  it("refuses unauthenticated visitors (401) and normal users (403) on every admin API", async () => {
    const calls = [
      () => sessionGet(jsonReq("/api/v1/admin/session", "GET")),
      () => overviewGet(jsonReq("/api/v1/admin/overview", "GET")),
      () => usersGet(jsonReq("/api/v1/admin/users", "GET")),
      () => auditGet(jsonReq("/api/v1/admin/audit-logs", "GET")),
      () => inboxGet(jsonReq("/api/v1/admin/inbox", "GET")),
      () => challengesGet(jsonReq("/api/v1/admin/challenges", "GET")),
      () => rolesPost(jsonReq("/api/v1/admin/roles", "POST", { username: "u_user", role: "support", grant: true })),
    ];

    actAs(null);
    for (const fn of calls) {
      expect((await fn()).status).toBe(401);
    }

    actAs(accounts.user!);
    for (const fn of calls) {
      expect((await fn()).status).toBe(403);
    }
  });

  it("enforces mandatory MFA enrollment and short session verification before admin APIs work", async () => {
    actAs(accounts.mfa_pending_admin!, false);
    const noMfa = await overviewGet(jsonReq("/api/v1/admin/overview", "GET"));
    expect(noMfa.status).toBe(403);
    expect((await noMfa.json()).error.code).toBe("MFA_ENROLLMENT_REQUIRED");

    // Enroll MFA
    const startRes = await mfaStart(jsonReq("/api/v1/admin/mfa/enroll", "POST"));
    expect(startRes.status).toBe(200);
    const { secret } = await startRes.json();

    const confirmRes = await mfaConfirm(
      jsonReq("/api/v1/admin/mfa/enroll", "PUT", { code: generateTotpCode(secret) })
    );
    expect(confirmRes.status).toBe(200);
    const confirmJson = await confirmRes.json();
    expect(confirmJson.recoveryCodes).toHaveLength(8);

    // Enrolled, but without admin session cookie -> MFA_VERIFICATION_REQUIRED
    const noSess = await overviewGet(jsonReq("/api/v1/admin/overview", "GET"));
    expect(noSess.status).toBe(403);
    expect((await noSess.json()).error.code).toBe("MFA_VERIFICATION_REQUIRED");

    // Start short admin session via /api/v1/admin/session
    const sessRes = await sessionPost(
      jsonReq("/api/v1/admin/session", "POST", { code: generateTotpCode(secret) })
    );
    expect(sessRes.status).toBe(200);
    // Simulate browser storing cookie
    const setCookieHeader = sessRes.headers.get("set-cookie") ?? "";
    const match = setCookieHeader.match(/consinzo_admin_session=([^;]+)/);
    expect(match?.[1]).toBeTruthy();
    adminSessionToken = match![1];

    const okOverview = await overviewGet(jsonReq("/api/v1/admin/overview", "GET"));
    expect(okOverview.status).toBe(200);
  });

  it("refuses every non-permitted role per endpoint according to the permission matrix", async () => {
    // organizer: overview OK, denied on users, audit, inbox, challenges, roles
    actAs(accounts.organizer!);
    expect((await overviewGet(jsonReq("/api/v1/admin/overview", "GET"))).status).toBe(200);
    expect((await usersGet(jsonReq("/api/v1/admin/users", "GET"))).status).toBe(403);
    expect((await auditGet(jsonReq("/api/v1/admin/audit-logs", "GET"))).status).toBe(403);
    expect((await inboxGet(jsonReq("/api/v1/admin/inbox", "GET"))).status).toBe(403);
    expect((await challengesGet(jsonReq("/api/v1/admin/challenges", "GET"))).status).toBe(403);

    // support: users:read & inbox OK, denied on audit, challenges, ban, delete, points
    actAs(accounts.support!);
    expect((await usersGet(jsonReq("/api/v1/admin/users", "GET"))).status).toBe(200);
    expect((await inboxGet(jsonReq("/api/v1/admin/inbox", "GET"))).status).toBe(200);
    expect((await auditGet(jsonReq("/api/v1/admin/audit-logs", "GET"))).status).toBe(403);
    expect((await challengesGet(jsonReq("/api/v1/admin/challenges", "GET"))).status).toBe(403);
    expect(
      (
        await userActionPost(
          jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
            action: "ban",
            reason: "test",
          }),
          { params: Promise.resolve({ id: accounts.user! }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await userActionPost(
          jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
            action: "adjust_points",
            delta: 10,
            reason: "test",
          }),
          { params: Promise.resolve({ id: accounts.user! }) }
        )
      ).status
    ).toBe(403);

    // moderator: audit & users:read OK, denied on invite, delete, inbox, challenges
    actAs(accounts.moderator!);
    expect((await auditGet(jsonReq("/api/v1/admin/audit-logs", "GET"))).status).toBe(200);
    expect(
      (
        await usersPost(
          jsonReq("/api/v1/admin/users", "POST", {
            email: "x@y.z",
            username: "new_u",
            displayName: "New",
          })
        )
      ).status
    ).toBe(403);
    expect((await inboxGet(jsonReq("/api/v1/admin/inbox", "GET"))).status).toBe(403);
    expect((await challengesGet(jsonReq("/api/v1/admin/challenges", "GET"))).status).toBe(403);

    // content_manager: challenges OK, denied on users, audit, inbox
    actAs(accounts.content_manager!);
    expect((await challengesGet(jsonReq("/api/v1/admin/challenges", "GET"))).status).toBe(200);
    expect((await usersGet(jsonReq("/api/v1/admin/users", "GET"))).status).toBe(403);
    expect((await auditGet(jsonReq("/api/v1/admin/audit-logs", "GET"))).status).toBe(403);
    expect((await inboxGet(jsonReq("/api/v1/admin/inbox", "GET"))).status).toBe(403);

    // admin: denied on users:admin_roles and users:delete
    actAs(accounts.admin!);
    expect(
      (
        await rolesPost(
          jsonReq("/api/v1/admin/roles", "POST", {
            username: "u_user",
            role: "super_admin",
            grant: true,
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await userActionPost(
          jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
            action: "delete_anonymise",
            reason: "test",
          }),
          { params: Promise.resolve({ id: accounts.user! }) }
        )
      ).status
    ).toBe(403);
  });

  it("requires re-authentication for destructive actions and protects the last super_admin", async () => {
    actAs(accounts.admin!);
    // admin has users:moderate, but ban requires elevated session
    const banRes = await userActionPost(
      jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
        action: "ban",
        reason: "policy violation",
      }),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(banRes.status).toBe(403);
    expect((await banRes.json()).error.code).toBe("REAUTH_REQUIRED");

    // Re-authenticate
    const reauthRes = await reauthPost(
      jsonReq("/api/v1/admin/reauth", "POST", {
        code: generateTotpCode(mfaSecrets.get(accounts.admin!)!),
      })
    );
    expect(reauthRes.status).toBe(200);

    // Now ban succeeds, then restore
    const banOk = await userActionPost(
      jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
        action: "ban",
        reason: "policy violation",
      }),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(banOk.status).toBe(200);

    const restoreOk = await userActionPost(
      jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", { action: "restore" }),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(restoreOk.status).toBe(200);

    // super_admin cannot remove the last super_admin
    actAs(accounts.super_admin!);
    const lastSuperRes = await rolesPost(
      jsonReq("/api/v1/admin/roles", "POST", {
        username: "u_super_admin",
        role: "super_admin",
        grant: false,
      })
    );
    expect(lastSuperRes.status).toBe(403);
  });
});

describe("Phase 1: User Management, Audit Log, Impersonation & Overview", () => {
  it("supports user detail, point adjustment (reason required), impersonation, and searchable audit log", async () => {
    actAs(accounts.super_admin!);

    const detailRes = await userDetailGet(
      jsonReq(`/api/v1/admin/users/${accounts.user}`, "GET"),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(detailRes.status).toBe(200);
    const detail = await detailRes.json();
    expect(detail.user.username).toBe("u_user");

    // Adjust points
    const ptsRes = await userActionPost(
      jsonReq(`/api/v1/admin/users/${accounts.user}`, "POST", {
        action: "adjust_points",
        delta: 120,
        reason: "Bounty bonus",
      }),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(ptsRes.status).toBe(200);
    expect((await ptsRes.json()).afterPoints).toBe(120);

    // Read-only impersonation
    const impRes = await impersonatePost(
      jsonReq(`/api/v1/admin/users/${accounts.user}/impersonate`, "POST", {
        reason: "Debugging profile view",
      }),
      { params: Promise.resolve({ id: accounts.user! }) }
    );
    expect(impRes.status).toBe(200);
    const impJson = await impRes.json();
    expect(impJson.readOnly).toBe(true);

    // Searchable audit log
    const auditRes = await auditGet(
      jsonReq("/api/v1/admin/audit-logs?q=Bounty", "GET")
    );
    expect(auditRes.status).toBe(200);
    const auditJson = await auditRes.json();
    expect(auditJson.items.length).toBeGreaterThanOrEqual(1);
    expect(auditJson.items[0].action).toBe("user.points_adjusted");

    // Track visit event & verify overview analytics
    await analyticsPost(
      jsonReq("/api/v1/analytics/event", "POST", {
        eventName: "visit",
        utmSource: "github",
      })
    );
    const ovRes = await overviewGet(jsonReq("/api/v1/admin/overview?compare=1", "GET"));
    expect(ovRes.status).toBe(200);
    const ov = await ovRes.json();
    expect(ov.analytics.kpis.totalUsers).toBeGreaterThanOrEqual(7);
    expect(ov.analytics.trafficSources[0].source).toBe("github");
  });
});
