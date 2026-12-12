import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// A private data directory so these tests never touch the developer's local store.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-inbox-test-"));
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

import { GET as inboxGet, PATCH as inboxPatch } from "@/app/api/v1/admin/inbox/route";
import { POST as rolesPost } from "@/app/api/v1/admin/roles/route";
import { POST as contactPost } from "@/app/api/v1/contact/route";
import { POST as feedbackPost } from "@/app/api/v1/feedback/route";
import { createUserAccount, signSessionToken } from "./auth";
import { confirmMfaEnrollment, createAdminSessionAfterMfa, startMfaEnrollment } from "./admin/session";
import { generateTotpCode } from "./admin/totp";
import { readDb, writeDb } from "./store";

let ipCounter = 0;
function post(url: string, body: unknown, raw = false) {
  ipCounter += 1;
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": `10.0.0.${ipCounter}` },
    body: raw ? (body as string) : JSON.stringify(body),
  });
}
function patch(body: unknown) {
  return new Request("http://localhost/api/v1/admin/inbox", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
const adminTokens = new Map<string, string>();
async function ensureAdminSession(userId: string) {
  if (adminTokens.has(userId)) return adminTokens.get(userId)!;
  const { secret } = await startMfaEnrollment({ userId, accountName: userId });
  await confirmMfaEnrollment({ userId, code: generateTotpCode(secret) });
  const created = await createAdminSessionAfterMfa({
    userId,
    code: generateTotpCode(secret),
    elevate: true,
    ipAddress: "127.0.0.1",
    userAgent: "vitest",
  });
  adminTokens.set(userId, created.rawToken);
  return created.rawToken;
}
function signInAs(userId: string | null) {
  sessionToken = userId
    ? signSessionToken({ userId, exp: Date.now() + 60_000 })
    : undefined;
  adminSessionToken = userId ? adminTokens.get(userId) : undefined;
}
function setRoles(userId: string, roles: string[]) {
  const db = readDb();
  db.users.find((u) => u.id === userId)!.roles = roles as never;
  writeDb(db);
}

const ids = { dev: "", admin: "", root: "" };

beforeAll(async () => {
  ids.dev = createUserAccount({ email: "dev@example.com", username: "dev_one", displayName: "Dev", password: "pw-123456" }).id;
  ids.admin = createUserAccount({ email: "pa@example.com", username: "plat_admin", displayName: "PA", password: "pw-123456" }).id;
  ids.root = createUserAccount({ email: "root@example.com", username: "root_admin", displayName: "Root", password: "pw-123456" }).id;
  setRoles(ids.admin, ["developer", "platform_admin"]);
  setRoles(ids.root, ["developer", "super_admin"]);
  await ensureAdminSession(ids.admin);
  await ensureAdminSession(ids.root);
});

afterAll(() => {
  fs.rmSync(dataDir, { recursive: true, force: true });
});

describe("Report a bug and contact forms", () => {
  it("saves a visitor's bug report with its rating and page", async () => {
    signInAs(null);
    const res = await feedbackPost(
      post("/api/v1/feedback", {
        kind: "bug",
        rating: 5,
        message: "Hidden evaluation fails with **Failed** although all public tests pass.",
        page: "Leaderboard",
        email: "",
      })
    );
    expect(res.status).toBe(201);
    const saved = readDb().contactMessages.at(-1)!;
    expect(saved.topic).toBe("bug");
    expect(saved.rating).toBe(5);
    expect(saved.page).toBe("Leaderboard");
    expect(saved.name).toBe("Visitor");
    expect(saved.handled).toBe(false);
  });

  it("records who sent it when the reporter is signed in, without copying their email", async () => {
    signInAs(ids.dev);
    const res = await feedbackPost(
      post("/api/v1/feedback", { kind: "idea", rating: 3, message: "Please add a dark editor theme." })
    );
    expect(res.status).toBe(201);
    const saved = readDb().contactMessages.at(-1)!;
    expect(saved.name).toBe("dev_one");
    expect(saved.userId).toBe(ids.dev);
    expect(saved.email).toBe("not-provided@feedback.invalid");
  });

  it("accepts the longest allowed report", async () => {
    signInAs(null);
    const res = await feedbackPost(
      post("/api/v1/feedback", { kind: "bug", rating: 1, message: "x".repeat(3500), page: "p".repeat(200) })
    );
    expect(res.status).toBe(201);
  });

  it("rejects bad input with a 400, never a 500", async () => {
    signInAs(null);
    const cases: unknown[] = [
      { kind: "bug", rating: 5, message: "short" },
      { kind: "bug", rating: 6, message: "long enough message" },
      { kind: "bug", rating: 0, message: "long enough message" },
      { kind: "nonsense", rating: 5, message: "long enough message" },
      { kind: "bug", rating: 5, message: "long enough message", email: "not-an-email" },
      { kind: "bug", rating: 5, message: "x".repeat(3501) },
      { kind: "bug", message: "long enough message" },
      [],
      null,
    ];
    for (const body of cases) {
      const res = await feedbackPost(post("/api/v1/feedback", body));
      expect(res.status, JSON.stringify(body).slice(0, 60)).toBe(400);
    }
    const notJson = await feedbackPost(post("/api/v1/feedback", "{not json", true));
    expect(notJson.status).toBe(400);
    const contactNotJson = await contactPost(post("/api/v1/contact", "<html>", true));
    expect(contactNotJson.status).toBe(400);
  });

  it("silently drops honeypot submissions", async () => {
    const before = readDb().contactMessages.length;
    const res = await feedbackPost(
      post("/api/v1/feedback", { kind: "bug", rating: 5, message: "I am a bot, hello.", company: "ACME" })
    );
    expect(res.status).toBe(201);
    expect(readDb().contactMessages.length).toBe(before);
  });

  it("saves an organizer access request from the contact form", async () => {
    signInAs(ids.dev);
    const res = await contactPost(
      post("/api/v1/contact", {
        name: "Dev One",
        email: "Dev@Example.com",
        topic: "organizer_access",
        message: "I run a university blockchain club and want to host contests.",
      })
    );
    expect(res.status).toBe(201);
    const saved = readDb().contactMessages.at(-1)!;
    expect(saved.topic).toBe("organizer_access");
    expect(saved.email).toBe("dev@example.com");
    expect(saved.userId).toBe(ids.dev);
  });

  it("rate limits one address", async () => {
    signInAs(null);
    const send = () =>
      contactPost(
        new Request("http://localhost/api/v1/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-real-ip": "10.9.9.9" },
          body: JSON.stringify({ name: "Flood", email: "f@example.com", topic: "general", message: "hello hello hello" }),
        })
      );
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await send()).status);
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });

  it("keeps every report when many arrive at the same moment", async () => {
    signInAs(null);
    const before = readDb().contactMessages.length;
    const results = await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        feedbackPost(post("/api/v1/feedback", { kind: "praise", rating: 4, message: `Concurrent praise number ${i}` }))
      )
    );
    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(readDb().contactMessages.length).toBe(before + 25);
  });
});

describe("Admin inbox", () => {
  it("is closed to visitors and ordinary accounts", async () => {
    signInAs(null);
    expect((await inboxGet(new Request("http://localhost/api/v1/admin/inbox"))).status).toBe(401);
    expect((await inboxPatch(patch({ id: crypto.randomUUID(), handled: true }))).status).toBe(401);
    signInAs(ids.dev);
    expect((await inboxGet(new Request("http://localhost/api/v1/admin/inbox"))).status).toBe(403);
    expect((await inboxPatch(patch({ id: crypto.randomUUID(), handled: true }))).status).toBe(403);
  });

  it("shows admins every message with open counts, and reads reports saved in the old format", async () => {
    const db = readDb();
    db.contactMessages.push({
      id: crypto.randomUUID(),
      name: "old_user",
      email: "not-provided@feedback.invalid",
      topic: "support",
      message: "[Bug report] [Rating 2/5] [Page Workspace]\nThe editor froze on submit.",
      createdAt: new Date(Date.now() + 1000).toISOString(),
    });
    writeDb(db);

    signInAs(ids.admin);
    const res = await inboxGet(new Request("http://localhost/api/v1/admin/inbox"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      messages: Array<{ id: string; topic: string; message: string; rating?: number; page?: string; email: string; username?: string; handled: boolean }>;
      openCounts: Record<string, number>;
      openTotal: number;
    };
    expect(body.openTotal).toBe(body.messages.length);
    expect(body.openCounts.bug).toBe(3);
    expect(body.openCounts.organizer_access).toBe(1);

    const legacy = body.messages[0]!;
    expect(legacy).toMatchObject({ topic: "bug", rating: 2, page: "Workspace", email: "", message: "The editor froze on submit." });
    const organizer = body.messages.find((m) => m.topic === "organizer_access")!;
    expect(organizer.username).toBe("dev_one");
  });

  it("marks a message handled, reopens it, and 404s on an unknown id", async () => {
    signInAs(ids.root);
    const first = ((await (await inboxGet(new Request("http://localhost/api/v1/admin/inbox"))).json()) as { messages: Array<{ id: string }> }).messages[0]!;
    expect((await inboxPatch(patch({ id: first.id, handled: true }))).status).toBe(200);

    const after = (await (await inboxGet(new Request("http://localhost/api/v1/admin/inbox"))).json()) as { messages: Array<{ id: string; handled: boolean }>; openTotal: number };
    expect(after.messages.find((m) => m.id === first.id)!.handled).toBe(true);
    expect(after.messages.at(-1)!.id).toBe(first.id); // handled messages sink to the bottom
    expect(after.openTotal).toBe(after.messages.length - 1);

    expect((await inboxPatch(patch({ id: first.id, handled: false }))).status).toBe(200);
    expect((await inboxPatch(patch({ id: crypto.randomUUID(), handled: true }))).status).toBe(404);
    expect((await inboxPatch(patch({ id: "not-a-uuid", handled: true }))).status).toBe(400);
  });
});

describe("Granting roles", () => {
  const change = (body: unknown) => rolesPost(post("/api/v1/admin/roles", body));

  it("is closed to visitors and ordinary accounts", async () => {
    signInAs(null);
    expect((await change({ username: "dev_one", role: "competition_organizer", grant: true })).status).toBe(401);
    signInAs(ids.dev);
    expect((await change({ username: "dev_one", role: "super_admin", grant: true })).status).toBe(403);
    expect(readDb().users.find((u) => u.id === ids.dev)!.roles).toEqual(["developer"]);
  });

  it("lets a platform admin make someone an organizer and take it back", async () => {
    signInAs(ids.admin);
    const granted = await change({ username: "@Dev_One", role: "competition_organizer", grant: true });
    expect(granted.status).toBe(200);
    expect(readDb().users.find((u) => u.id === ids.dev)!.roles).toEqual(["developer", "competition_organizer"]);
    // Granting twice changes nothing.
    await change({ username: "dev_one", role: "competition_organizer", grant: true });
    expect(readDb().users.find((u) => u.id === ids.dev)!.roles).toEqual(["developer", "competition_organizer"]);
    expect(readDb().adminAuditLogs[0]).toMatchObject({ action: "role.granted", actorId: ids.admin });

    const revoked = await change({ username: "dev_one", role: "competition_organizer", grant: false });
    expect(revoked.status).toBe(200);
    expect(readDb().users.find((u) => u.id === ids.dev)!.roles).toEqual(["developer"]);
  });

  it("stops a platform admin from handing out admin roles", async () => {
    signInAs(ids.admin);
    expect((await change({ username: "dev_one", role: "super_admin", grant: true })).status).toBe(403);
    expect((await change({ username: "dev_one", role: "platform_admin", grant: true })).status).toBe(403);
    expect((await change({ username: "root_admin", role: "super_admin", grant: false })).status).toBe(403);
    expect(readDb().users.find((u) => u.id === ids.root)!.roles).toContain("super_admin");
  });

  it("lets a super admin grant admin roles but not remove their own", async () => {
    signInAs(ids.root);
    expect((await change({ username: "dev_one", role: "platform_admin", grant: true })).status).toBe(200);
    expect(readDb().users.find((u) => u.id === ids.dev)!.roles).toContain("platform_admin");
    expect((await change({ username: "root_admin", role: "super_admin", grant: false })).status).toBe(403);
    expect(readDb().users.find((u) => u.id === ids.root)!.roles).toContain("super_admin");
  });

  it("answers clearly for unknown users and bad input", async () => {
    signInAs(ids.root);
    expect((await change({ username: "nobody_here", role: "competition_organizer", grant: true })).status).toBe(404);
    expect((await change({ username: "dev_one", role: "developer", grant: true })).status).toBe(400);
    expect((await change({ username: "a b", role: "competition_organizer", grant: true })).status).toBe(400);
    expect((await change({ username: "dev_one", role: "competition_organizer" })).status).toBe(400);
  });
});
