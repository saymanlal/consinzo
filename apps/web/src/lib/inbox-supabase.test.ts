import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The inbox against a stand-in for Supabase, covering a database with and without
 * migration 0015 and one where the table cannot be written at all.
 */
type Row = Record<string, unknown>;
const state = {
  mode: "migrated" as "migrated" | "legacy" | "broken",
  rows: [] as Row[],
};
const LEGACY_COLUMNS = new Set(["id", "name", "email", "topic", "message", "handled", "created_at"]);
const LEGACY_TOPICS = new Set(["general", "support", "partnership", "security", "press"]);

function insert(row: Row) {
  if (state.mode === "broken") {
    return { error: { code: "PGRST205", message: "Could not find the table 'public.contact_messages'" } };
  }
  if (state.mode === "legacy") {
    const unknown = Object.keys(row).find((k) => !LEGACY_COLUMNS.has(k));
    if (unknown) return { error: { code: "PGRST204", message: `Could not find the '${unknown}' column` } };
    if (!LEGACY_TOPICS.has(String(row.topic))) return { error: { code: "23514", message: "topic check" } };
    if (String(row.name).length < 2) return { error: { code: "23514", message: "name check" } };
  }
  state.rows.push({ handled: false, created_at: new Date().toISOString(), ...row });
  return { error: null };
}

vi.mock("./env", () => ({ getServerEnv: () => ({ isSupabaseConfigured: true }) }));
vi.mock("./supabase", () => ({
  getSupabaseAdminClient: () => ({
    from: (table: string) => {
      if (table === "profiles") {
        return { select: () => ({ in: async () => ({ data: [{ id: "u1", username: "alice" }] }) }) };
      }
      return {
        insert: async (row: Row) => insert(row),
        select: () => ({
          order: () => ({
            order: () => ({
              limit: async () =>
                state.mode === "broken"
                  ? { data: null, error: { code: "PGRST205", message: "missing" } }
                  : { data: state.rows, error: null },
            }),
          }),
        }),
        update: (patch: Row) => ({
          eq: (_col: string, id: string) => ({
            select: async () => {
              if (state.mode === "legacy" && Object.keys(patch).some((k) => !LEGACY_COLUMNS.has(k))) {
                return { data: null, error: { code: "PGRST204", message: "unknown column" } };
              }
              const hit = state.rows.filter((r) => r.id === id);
              hit.forEach((r) => Object.assign(r, patch));
              return { data: hit.map((r) => ({ id: r.id })), error: null };
            },
          }),
        }),
      };
    },
  }),
}));

import { listInboxMessages, saveInboxMessage, setInboxMessageHandled } from "./inbox";

const report = {
  name: "a",
  email: "",
  topic: "bug" as const,
  message: "Submitting shows Failed although public tests pass.",
  rating: 5,
  page: "Workspace",
  userId: "u1",
};

beforeEach(() => {
  state.rows = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("Inbox on Supabase", () => {
  it("stores structured fields once migration 0015 is applied", async () => {
    state.mode = "migrated";
    await saveInboxMessage(report);
    expect(state.rows[0]).toMatchObject({ topic: "bug", rating: 5, page: "Workspace", user_id: "u1" });
    const { messages, openCounts } = await listInboxMessages();
    expect(messages[0]).toMatchObject({ topic: "bug", rating: 5, username: "alice", email: "" });
    expect(openCounts.bug).toBe(1);
  });

  it("still keeps the report on a database without migration 0015", async () => {
    state.mode = "legacy";
    await saveInboxMessage(report);
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0]!.topic).toBe("support");
    expect(String(state.rows[0]!.name).length).toBeGreaterThanOrEqual(2);
    const { messages } = await listInboxMessages();
    expect(messages[0]).toMatchObject({ topic: "bug", rating: 5, page: "Workspace", message: report.message });

    await saveInboxMessage({ name: "Org", email: "o@example.com", topic: "organizer_access", message: "Please let me host contests." });
    const listing = await listInboxMessages();
    expect(listing.openCounts.organizer_access).toBe(1);

    const id = String(state.rows[0]!.id);
    expect(await setInboxMessageHandled({ id, handled: true, actorId: "admin" })).toBe(true);
    expect(state.rows[0]!.handled).toBe(true);
    expect(await setInboxMessageHandled({ id: "missing", handled: true, actorId: "admin" })).toBe(false);
  });

  it("keeps a 4000-character legacy message within the column limit", async () => {
    state.mode = "legacy";
    await saveInboxMessage({ ...report, topic: "support", name: "Someone", message: "y".repeat(4000) });
    expect(String(state.rows[0]!.message).length).toBeLessThanOrEqual(4000);
  });

  it("answers with a readable 503, not a 500, when the table cannot be written or read", async () => {
    state.mode = "broken";
    await expect(saveInboxMessage(report)).rejects.toMatchObject({ status: 503, code: "INBOX_UNAVAILABLE" });
    await expect(listInboxMessages()).rejects.toMatchObject({ status: 503 });
  });
});
