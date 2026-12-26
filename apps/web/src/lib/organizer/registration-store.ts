import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "../env";
import { readDb, writeDb } from "../store";
import { getSupabaseAdminClient } from "../supabase";
import {
  makeTicketCode,
  type AttendeeRole,
  type EventRegistration,
  type FeeStatus,
  type RegistrationSource,
  type RegistrationStatus,
} from "./event-model";

/**
 * Persistence for the attendee ledger and contest entries, for both the local store and
 * Supabase.
 *
 * Rule kept by every writer: for a ledger row that has a `userId`, a contest entry exists
 * exactly while the row's status is `confirmed`. Entrants with no ledger row are confirmed
 * platform registrations.
 */

export interface ContestRef {
  slug: string;
  /** Supabase row id. Absent in the local store. */
  id?: string;
}

export interface Entrant {
  userId: string;
  username: string;
  displayName: string;
  registeredAt?: string;
}

export const PLATFORM_ROW_PREFIX = "platform-";

function supabaseOrNull() {
  return getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
}

function requireContestId(contest: ContestRef): string {
  if (!contest.id) {
    throw new ConsinzoError("NOT_FOUND", "Event not found.", 404);
  }
  return contest.id;
}

function ledgerError(message: string | undefined): ConsinzoError {
  if (message && /event_registrations|schema cache/i.test(message)) {
    return new ConsinzoError(
      "MIGRATION_REQUIRED",
      "Attendee registrations need database migration 0020. Apply it and try again.",
      503
    );
  }
  if (message && /duplicate key|unique/i.test(message)) {
    return new ConsinzoError(
      "REGISTRATION_EXISTS",
      "This person is already registered for the event.",
      409
    );
  }
  return new ConsinzoError("REGISTRATION_WRITE_FAILED", message ?? "Could not save the registration.", 400);
}

export function newTicketCode(): string {
  return makeTicketCode(crypto.randomBytes(8));
}

/** The same entrant always gets the same code, so it survives becoming a ledger row. */
export function platformTicketCode(contestSlug: string, userId: string): string {
  return makeTicketCode(crypto.createHash("sha256").update(`${contestSlug}:${userId}`).digest());
}

type Row = Record<string, unknown>;

function text(value: unknown): string | undefined {
  return value === null || value === undefined || value === "" ? undefined : String(value);
}

function iso(value: unknown): string | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}

const LEDGER_SELECT =
  "id, contest_id, user_id, full_name, email, phone, organization, team_name, role, status, fee_status, source, ticket_code, checked_in_at, notes, created_at, updated_at, profiles!event_registrations_user_id_fkey(username)";

function fromRow(row: Row, contestSlug: string): EventRegistration {
  const profile = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as
    | { username?: string }
    | null
    | undefined;
  return {
    id: String(row.id),
    contestSlug,
    userId: text(row.user_id),
    username: profile?.username,
    fullName: String(row.full_name ?? ""),
    email: text(row.email),
    phone: text(row.phone),
    organization: text(row.organization),
    teamName: text(row.team_name),
    role: (text(row.role) ?? "participant") as AttendeeRole,
    status: (text(row.status) ?? "confirmed") as RegistrationStatus,
    feeStatus: (text(row.fee_status) ?? "not_required") as FeeStatus,
    source: (text(row.source) ?? "manual") as RegistrationSource,
    ticketCode: String(row.ticket_code ?? ""),
    checkedInAt: iso(row.checked_in_at),
    notes: text(row.notes),
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at) ?? new Date().toISOString(),
  };
}

function toRow(reg: EventRegistration, contestId: string, createdBy?: string): Row {
  return {
    id: reg.id,
    contest_id: contestId,
    user_id: reg.userId ?? null,
    full_name: reg.fullName,
    email: reg.email ?? null,
    phone: reg.phone ?? null,
    organization: reg.organization ?? null,
    team_name: reg.teamName ?? null,
    role: reg.role,
    status: reg.status,
    fee_status: reg.feeStatus,
    source: reg.source,
    ticket_code: reg.ticketCode,
    checked_in_at: reg.checkedInAt ?? null,
    notes: reg.notes ?? null,
    created_by: createdBy ?? null,
    created_at: reg.createdAt,
    updated_at: reg.updatedAt,
  };
}

function withLocalUsernames(rows: EventRegistration[]): EventRegistration[] {
  if (!rows.some((r) => r.userId)) return rows;
  const db = readDb();
  const usernames = new Map(db.users.map((u) => [u.id, u.username]));
  return rows.map((r) => (r.userId ? { ...r, username: usernames.get(r.userId) ?? r.username } : r));
}

export async function listLedger(contest: ContestRef): Promise<EventRegistration[]> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const { data, error } = await supabase
      .from("event_registrations")
      .select(LEDGER_SELECT)
      .eq("contest_id", requireContestId(contest))
      .order("created_at", { ascending: true })
      .limit(10000);
    // Before migration 0020 there is no ledger; platform entrants still list.
    if (error) return [];
    return (data ?? []).map((row) => fromRow(row as Row, contest.slug));
  }
  return withLocalUsernames(
    readDb().eventRegistrations.filter((r) => r.contestSlug === contest.slug)
  );
}

export async function findLedgerRowByUser(
  contest: ContestRef,
  userId: string
): Promise<EventRegistration | null> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const { data } = await supabase
      .from("event_registrations")
      .select(LEDGER_SELECT)
      .eq("contest_id", requireContestId(contest))
      .eq("user_id", userId)
      .maybeSingle();
    return data ? fromRow(data as Row, contest.slug) : null;
  }
  return (
    readDb().eventRegistrations.find((r) => r.contestSlug === contest.slug && r.userId === userId) ?? null
  );
}

export async function insertLedgerRows(
  contest: ContestRef,
  rows: EventRegistration[],
  createdBy?: string
): Promise<void> {
  if (rows.length === 0) return;
  const supabase = supabaseOrNull();
  if (supabase) {
    const contestId = requireContestId(contest);
    const { error } = await supabase
      .from("event_registrations")
      .insert(rows.map((r) => toRow(r, contestId, createdBy)));
    if (error) throw ledgerError(error.message);
    return;
  }
  const db = readDb();
  db.eventRegistrations.push(...rows.map(({ username: _username, ...rest }) => rest));
  writeDb(db);
}

export async function updateLedgerRow(contest: ContestRef, row: EventRegistration): Promise<void> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const contestId = requireContestId(contest);
    const { id: _id, contest_id: _contestId, created_by: _createdBy, created_at: _createdAt, ...patch } = toRow(
      row,
      contestId
    );
    const { error } = await supabase
      .from("event_registrations")
      .update(patch)
      .eq("id", row.id)
      .eq("contest_id", contestId);
    if (error) throw ledgerError(error.message);
    return;
  }
  const db = readDb();
  const index = db.eventRegistrations.findIndex((r) => r.id === row.id && r.contestSlug === contest.slug);
  if (index === -1) throw new ConsinzoError("NOT_FOUND", "Registration not found.", 404);
  const { username: _username, ...stored } = row;
  db.eventRegistrations[index] = stored;
  writeDb(db);
}

export async function updateLedgerRows(contest: ContestRef, rows: EventRegistration[]): Promise<void> {
  if (rows.length === 0) return;
  const supabase = supabaseOrNull();
  if (supabase) {
    const contestId = requireContestId(contest);
    const { error } = await supabase
      .from("event_registrations")
      .upsert(
        rows.map((r) => {
          const { created_by: _createdBy, ...row } = toRow(r, contestId);
          return row;
        }),
        { onConflict: "id" }
      );
    if (error) throw ledgerError(error.message);
    return;
  }
  const db = readDb();
  const byId = new Map(rows.map((r) => [r.id, r]));
  db.eventRegistrations = db.eventRegistrations.map((existing) => {
    const next = existing.contestSlug === contest.slug ? byId.get(existing.id) : undefined;
    if (!next) return existing;
    const { username: _username, ...stored } = next;
    return stored;
  });
  writeDb(db);
}

export async function deleteLedgerRows(contest: ContestRef, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase
      .from("event_registrations")
      .delete()
      .eq("contest_id", requireContestId(contest))
      .in("id", ids);
    if (error) throw ledgerError(error.message);
    return;
  }
  const db = readDb();
  const drop = new Set(ids);
  db.eventRegistrations = db.eventRegistrations.filter(
    (r) => !(r.contestSlug === contest.slug && drop.has(r.id))
  );
  writeDb(db);
}

export async function listEntrants(contest: ContestRef): Promise<Entrant[]> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const { data } = await supabase
      .from("contest_entries")
      .select("user_id, registered_at, profiles(username, display_name)")
      .eq("contest_id", requireContestId(contest))
      .order("registered_at", { ascending: true })
      .limit(10000);
    return (data ?? []).map((row: Row) => {
      const profile = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as
        | { username?: string; display_name?: string }
        | null
        | undefined;
      return {
        userId: String(row.user_id),
        username: profile?.username ?? "developer",
        displayName: profile?.display_name ?? profile?.username ?? "Developer",
        registeredAt: iso(row.registered_at),
      };
    });
  }
  const db = readDb();
  const contestRow = db.contests.find((c) => c.slug === contest.slug);
  if (!contestRow) return [];
  const users = new Map(db.users.map((u) => [u.id, u]));
  return contestRow.registeredUserIds.map((userId) => {
    const user = users.get(userId);
    return {
      userId,
      username: user?.username ?? "developer",
      displayName: user?.displayName ?? user?.username ?? "Developer",
    };
  });
}

export async function addEntries(contest: ContestRef, userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  const supabase = supabaseOrNull();
  if (supabase) {
    const contestId = requireContestId(contest);
    const { error } = await supabase.from("contest_entries").upsert(
      userIds.map((userId) => ({ contest_id: contestId, user_id: userId })),
      { onConflict: "contest_id,user_id", ignoreDuplicates: true }
    );
    if (error) throw new ConsinzoError("REGISTRATION_WRITE_FAILED", error.message, 400);
    return;
  }
  const db = readDb();
  const contestRow = db.contests.find((c) => c.slug === contest.slug);
  if (!contestRow) throw new ConsinzoError("NOT_FOUND", "Event not found.", 404);
  for (const userId of userIds) {
    if (!contestRow.registeredUserIds.includes(userId)) contestRow.registeredUserIds.push(userId);
  }
  writeDb(db);
}

export async function removeEntries(contest: ContestRef, userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase
      .from("contest_entries")
      .delete()
      .eq("contest_id", requireContestId(contest))
      .in("user_id", userIds);
    if (error) throw new ConsinzoError("REGISTRATION_WRITE_FAILED", error.message, 400);
    return;
  }
  const db = readDb();
  const contestRow = db.contests.find((c) => c.slug === contest.slug);
  if (!contestRow) return;
  const drop = new Set(userIds);
  contestRow.registeredUserIds = contestRow.registeredUserIds.filter((id) => !drop.has(id));
  writeDb(db);
}

/** Looks up a platform account by username or email, for linking an attendee to it. */
export async function findPlatformUser(
  handle: string
): Promise<{ userId: string; username: string; displayName: string } | null> {
  const needle = handle.trim().replace(/^@/, "").toLowerCase();
  if (!needle) return null;
  const supabase = supabaseOrNull();
  if (supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("id, username, display_name")
      .eq("username", needle)
      .maybeSingle();
    return data
      ? {
          userId: String(data.id),
          username: String(data.username),
          displayName: String(data.display_name ?? data.username),
        }
      : null;
  }
  const user = readDb().users.find((u) => u.username.toLowerCase() === needle);
  return user ? { userId: user.id, username: user.username, displayName: user.displayName } : null;
}

/**
 * The full attendee list: every ledger row, plus a confirmed row for each platform entrant
 * who has no ledger row yet. Oldest first.
 */
export function mergeRegistrations(
  contestSlug: string,
  ledger: EventRegistration[],
  entrants: Entrant[]
): EventRegistration[] {
  const entrantById = new Map(entrants.map((e) => [e.userId, e]));
  const inLedger = new Set<string>();
  const rows = ledger.map((row) => {
    if (!row.userId) return row;
    inLedger.add(row.userId);
    const entrant = entrantById.get(row.userId);
    return entrant ? { ...row, username: entrant.username } : row;
  });
  for (const entrant of entrants) {
    if (inLedger.has(entrant.userId)) continue;
    const at = entrant.registeredAt ?? new Date(0).toISOString();
    rows.push({
      id: `${PLATFORM_ROW_PREFIX}${entrant.userId}`,
      contestSlug,
      userId: entrant.userId,
      username: entrant.username,
      fullName: entrant.displayName,
      role: "participant",
      status: "confirmed",
      feeStatus: "not_required",
      source: "platform",
      ticketCode: platformTicketCode(contestSlug, entrant.userId),
      createdAt: at,
      updatedAt: at,
    });
  }
  return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function listRegistrations(contest: ContestRef): Promise<EventRegistration[]> {
  const [ledger, entrants] = await Promise.all([listLedger(contest), listEntrants(contest)]);
  return mergeRegistrations(contest.slug, ledger, entrants);
}

export function countConfirmed(rows: Array<Pick<EventRegistration, "status">>): number {
  return rows.reduce((n, r) => n + (r.status === "confirmed" ? 1 : 0), 0);
}
