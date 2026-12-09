import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "./env";
import { readDb, writeDb, type StoredContactMessage } from "./store";
import { getSupabaseAdminClient } from "./supabase";

/**
 * The team inbox: bug reports, ideas, praise, organizer access requests and contact messages.
 * Everything a visitor sends lands in one place (`contact_messages`) and is read from the
 * admin console.
 */

export const INBOX_TOPICS = [
  "bug",
  "idea",
  "praise",
  "organizer_access",
  "general",
  "support",
  "partnership",
  "security",
  "press",
] as const;
export type InboxTopic = (typeof INBOX_TOPICS)[number];

export interface InboxMessage {
  id: string;
  name: string;
  email: string;
  topic: InboxTopic;
  message: string;
  rating?: number;
  page?: string;
  userId?: string;
  /** Account username when the sender was signed in. */
  username?: string;
  handled: boolean;
  handledAt?: string;
  createdAt: string;
}

export interface NewInboxMessage {
  name: string;
  email: string;
  topic: InboxTopic;
  message: string;
  rating?: number;
  page?: string;
  userId?: string;
}

const NO_EMAIL = "not-provided@feedback.invalid";
const LOCAL_INBOX_LIMIT = 2000;

/** Topics the table accepted before migration 0015. */
const LEGACY_TOPIC: Record<InboxTopic, string> = {
  bug: "support",
  idea: "support",
  praise: "support",
  organizer_access: "partnership",
  general: "general",
  support: "support",
  partnership: "partnership",
  security: "security",
  press: "press",
};
const LEGACY_LABEL: Partial<Record<InboxTopic, string>> = {
  bug: "Bug report",
  idea: "Improvement idea",
  praise: "Praise",
  organizer_access: "Organizer access request",
};

function logInbox(event: string, error: { code?: string; message?: string }) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service: "consinzo-web",
      level: "error",
      event,
      errorCode: error.code,
      errorMessage: error.message,
    })
  );
}

function legacyMessage(input: NewInboxMessage): string {
  const label = LEGACY_LABEL[input.topic];
  if (!label && !input.rating && !input.page) return input.message;
  const header = [
    label ? `[${label}]` : "",
    input.rating ? `[Rating ${input.rating}/5]` : "",
    input.page ? `[Page ${input.page}]` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `${header}\n${input.message}`.slice(0, 4000);
}

/**
 * Rows written before migration 0015 carry their kind, rating and page as a text header in
 * the message. Read it back so old and new rows look the same in the inbox.
 */
function parseLegacyHeader(
  topic: string,
  message: string
): { topic: InboxTopic; message: string; rating?: number; page?: string } {
  const safeTopic = (INBOX_TOPICS as readonly string[]).includes(topic)
    ? (topic as InboxTopic)
    : "general";
  const newline = message.indexOf("\n");
  const first = newline === -1 ? "" : message.slice(0, newline);
  const label = /^\[(Bug report|Improvement idea|Praise|Organizer access request)\]/.exec(first);
  if (!label) return { topic: safeTopic, message };
  const rating = /\[Rating ([1-5])\/5\]/.exec(first);
  const page = /\[Page ([^\]]{1,200})\]/.exec(first);
  const kind: InboxTopic =
    label[1] === "Bug report"
      ? "bug"
      : label[1] === "Improvement idea"
        ? "idea"
        : label[1] === "Praise"
          ? "praise"
          : "organizer_access";
  return {
    topic: kind,
    message: message.slice(newline + 1),
    rating: rating ? Number(rating[1]) : undefined,
    page: page?.[1],
  };
}

function fromRow(row: Record<string, unknown>): InboxMessage {
  const parsed = parseLegacyHeader(String(row.topic ?? "general"), String(row.message ?? ""));
  const email = String(row.email ?? "");
  return {
    id: String(row.id),
    name: String(row.name ?? "Visitor"),
    email: email === NO_EMAIL ? "" : email,
    topic: parsed.topic,
    message: parsed.message,
    rating: typeof row.rating === "number" ? row.rating : parsed.rating,
    page: typeof row.page === "string" && row.page ? row.page : parsed.page,
    userId: typeof row.user_id === "string" ? row.user_id : undefined,
    handled: Boolean(row.handled),
    handledAt: typeof row.handled_at === "string" ? row.handled_at : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function fromLocal(m: StoredContactMessage): InboxMessage {
  const parsed = parseLegacyHeader(m.topic, m.message);
  return {
    id: m.id,
    name: m.name,
    email: m.email === NO_EMAIL ? "" : m.email,
    topic: parsed.topic,
    message: parsed.message,
    rating: m.rating ?? parsed.rating,
    page: m.page ?? parsed.page,
    userId: m.userId,
    handled: Boolean(m.handled),
    handledAt: m.handledAt,
    createdAt: m.createdAt,
  };
}

/** Saves a message for the team. Throws a 503 the visitor can read when storage is down. */
export async function saveInboxMessage(input: NewInboxMessage): Promise<{ id: string }> {
  const id = crypto.randomUUID();
  const name = input.name.trim().slice(0, 80) || "Visitor";
  const email = (input.email.trim() || NO_EMAIL).toLowerCase().slice(0, 160);
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (supabase) {
    const { error } = await supabase.from("contact_messages").insert({
      id,
      name,
      email,
      topic: input.topic,
      message: input.message,
      rating: input.rating ?? null,
      page: input.page || null,
      user_id: input.userId ?? null,
    });
    if (!error) return { id };

    // A database that has not had migration 0015 applied rejects the new columns and topics.
    // Fall back to the original shape so the message is still kept.
    logInbox("inbox_insert_failed", error);
    const { error: legacyError } = await supabase.from("contact_messages").insert({
      id,
      name: name.length < 2 ? name.padEnd(2, "_") : name,
      email,
      topic: LEGACY_TOPIC[input.topic],
      message: legacyMessage(input),
    });
    if (!legacyError) return { id };

    logInbox("inbox_legacy_insert_failed", legacyError);
    throw new ConsinzoError(
      "INBOX_UNAVAILABLE",
      "We could not save your message right now. Please try again in a few minutes.",
      503
    );
  }

  const db = readDb();
  const record: StoredContactMessage = {
    id,
    name,
    email,
    topic: input.topic,
    message: input.message,
    rating: input.rating,
    page: input.page || undefined,
    userId: input.userId,
    handled: false,
    createdAt: new Date().toISOString(),
  };
  db.contactMessages = [...(db.contactMessages ?? []), record].slice(-LOCAL_INBOX_LIMIT);
  writeDb(db);
  return { id };
}

export interface InboxListing {
  messages: InboxMessage[];
  /** Open (not yet handled) messages per topic, across the whole inbox. */
  openCounts: Record<InboxTopic, number>;
  openTotal: number;
}

function emptyCounts(): Record<InboxTopic, number> {
  return Object.fromEntries(INBOX_TOPICS.map((t) => [t, 0])) as Record<InboxTopic, number>;
}

/** The newest messages, open ones first. */
export async function listInboxMessages(options?: { limit?: number }): Promise<InboxListing> {
  const limit = Math.min(Math.max(options?.limit ?? 200, 1), 500);
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  let all: InboxMessage[];
  if (supabase) {
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("handled", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      logInbox("inbox_list_failed", error);
      throw new ConsinzoError(
        "INBOX_UNAVAILABLE",
        "The inbox table could not be read. Apply the latest database migrations (0015) and reload.",
        503
      );
    }
    all = (data ?? []).map((row) => fromRow(row as Record<string, unknown>));
    const userIds = [...new Set(all.map((m) => m.userId).filter((id): id is string => Boolean(id)))];
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);
      const byId = new Map((profiles ?? []).map((p) => [String(p.id), String(p.username)]));
      for (const m of all) if (m.userId) m.username = byId.get(m.userId);
    }
  } else {
    const db = readDb();
    const byId = new Map(db.users.map((u) => [u.id, u.username]));
    all = (db.contactMessages ?? [])
      .map(fromLocal)
      .map((m) => (m.userId ? { ...m, username: byId.get(m.userId) } : m))
      .sort(
        (a, b) => Number(a.handled) - Number(b.handled) || b.createdAt.localeCompare(a.createdAt)
      )
      .slice(0, limit);
  }

  const openCounts = emptyCounts();
  let openTotal = 0;
  for (const m of all) {
    if (m.handled) continue;
    openCounts[m.topic] += 1;
    openTotal += 1;
  }
  return { messages: all, openCounts, openTotal };
}

/** Marks a message done (or reopens it). Returns false when the id is unknown. */
export async function setInboxMessageHandled(input: {
  id: string;
  handled: boolean;
  actorId: string;
}): Promise<boolean> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const full = await supabase
      .from("contact_messages")
      .update({
        handled: input.handled,
        handled_at: input.handled ? new Date().toISOString() : null,
        handled_by: input.handled ? input.actorId : null,
      })
      .eq("id", input.id)
      .select("id");
    if (!full.error) return (full.data ?? []).length > 0;

    // Before migration 0015 only the `handled` flag exists.
    logInbox("inbox_update_failed", full.error);
    const basic = await supabase
      .from("contact_messages")
      .update({ handled: input.handled })
      .eq("id", input.id)
      .select("id");
    if (basic.error) {
      logInbox("inbox_legacy_update_failed", basic.error);
      throw new ConsinzoError("INBOX_UNAVAILABLE", "The message could not be updated.", 503);
    }
    return (basic.data ?? []).length > 0;
  }

  const db = readDb();
  const msg = (db.contactMessages ?? []).find((m) => m.id === input.id);
  if (!msg) return false;
  msg.handled = input.handled;
  msg.handledAt = input.handled ? new Date().toISOString() : undefined;
  writeDb(db);
  return true;
}
