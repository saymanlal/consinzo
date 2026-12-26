import crypto from "node:crypto";
import type { RoleName } from "@consinzo/shared";
import { ConsinzoError } from "@consinzo/shared";
import { normalizeFairPlayConfig } from "../contest-fairness";
import { getPublicChallengeBySlug } from "../challenges";
import {
  createContestRecord,
  getContestDetailsAndStandings,
  listAuditLogs,
  writeAuditLog,
} from "../data-adapter";
import { getServerEnv } from "../env";
import {
  readDb,
  writeDb,
  type ContestAnnouncement,
  type ContestFairPlayConfig,
  type StoredAuditLog,
  type StoredContest,
} from "../store";
import { getSupabaseAdminClient } from "../supabase";
import { hydrateLocalContest, mapContestRow } from "./contest-row";
import {
  EVENT_KIND_PRESETS,
  allotPrizesFromRanking,
  computeEventPhase,
  filterRegistrations,
  isValidTimeZone,
  normalizeEventDetails,
  shiftEventDates,
  slugify,
  summarizePrizes,
  summarizeRegistrations,
  validatePrizes,
  validateSchedule,
  type AttendeeRole,
  type EventDetails,
  type EventPhase,
  type EventPrizes,
  type EventRegistration,
  type FeeStatus,
  type ImportedAttendee,
  type PrizeSummary,
  type RankedRecipient,
  type RegistrationFilter,
  type RegistrationSource,
  type RegistrationStats,
  type RegistrationStatus,
} from "./event-model";
import {
  PLATFORM_ROW_PREFIX,
  addEntries,
  countConfirmed,
  deleteLedgerRows,
  findPlatformUser,
  insertLedgerRows,
  listRegistrations,
  mergeRegistrations,
  newTicketCode,
  removeEntries,
  updateLedgerRows,
  type ContestRef,
  type Entrant,
} from "./registration-store";

export const ORGANIZER_ROLES: RoleName[] = ["competition_organizer", "platform_admin", "super_admin"];

export interface OrganizerActor {
  id: string;
  isPlatformAdmin: boolean;
}

export function toOrganizerActor(user: { id: string; roles: RoleName[] }): OrganizerActor {
  return {
    id: user.id,
    isPlatformAdmin: user.roles.includes("platform_admin") || user.roles.includes("super_admin"),
  };
}

type ContestWithCount = StoredContest & { participantCount: number };

interface LoadedEvent {
  contest: ContestWithCount;
  ref: ContestRef;
  announcements: ContestAnnouncement[];
}

export interface OrganizerEvent extends ContestWithCount {
  event: EventDetails;
  phase: EventPhase;
  announcements: ContestAnnouncement[];
  registrationStats: RegistrationStats;
  prizeSummary: PrizeSummary;
}

const CONTEST_SELECT =
  "*, contest_challenges(display_order, challenges(slug)), contest_entries(user_id), contest_announcements(id, title, body, created_at)";

function supabaseOrNull() {
  return getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
}

type Row = Record<string, unknown>;

function mapLoaded(row: Row): LoadedEvent {
  const announcements = ((row.contest_announcements as Row[] | undefined) ?? [])
    .map((a) => ({
      id: String(a.id),
      title: String(a.title),
      body: String(a.body),
      createdAt: new Date(String(a.created_at)).toISOString(),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { contest: mapContestRow(row), ref: { slug: String(row.slug), id: String(row.id) }, announcements };
}

function localLoaded(contest: StoredContest): LoadedEvent {
  return {
    contest: hydrateLocalContest(contest),
    ref: { slug: contest.slug },
    announcements: [...(contest.announcements ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

async function loadEvents(actor: OrganizerActor): Promise<LoadedEvent[]> {
  const supabase = supabaseOrNull();
  if (supabase) {
    let query = supabase.from("contests").select(CONTEST_SELECT).order("starts_at", { ascending: false });
    if (!actor.isPlatformAdmin) query = query.eq("organizer_id", actor.id);
    const { data, error } = await query.limit(500);
    if (error) throw new ConsinzoError("EVENTS_LOAD_FAILED", error.message, 500);
    return (data ?? []).map((row) => mapLoaded(row as Row));
  }
  return readDb()
    .contests.filter((c) => actor.isPlatformAdmin || c.organizerId === actor.id)
    .map(localLoaded)
    .sort((a, b) => b.contest.startsAt.localeCompare(a.contest.startsAt));
}

async function loadEvent(actor: OrganizerActor, slug: string): Promise<LoadedEvent> {
  const supabase = supabaseOrNull();
  let loaded: LoadedEvent | null;
  if (supabase) {
    const { data, error } = await supabase.from("contests").select(CONTEST_SELECT).eq("slug", slug).maybeSingle();
    if (error) throw new ConsinzoError("EVENTS_LOAD_FAILED", error.message, 500);
    loaded = data ? mapLoaded(data as Row) : null;
  } else {
    const contest = readDb().contests.find((c) => c.slug === slug);
    loaded = contest ? localLoaded(contest) : null;
  }
  if (!loaded) throw new ConsinzoError("NOT_FOUND", "Event not found.", 404);
  if (loaded.contest.organizerId !== actor.id && !actor.isPlatformAdmin) {
    throw new ConsinzoError("FORBIDDEN", "Only the event organiser or a platform admin can manage this event.", 403);
  }
  return loaded;
}

function describe(
  loaded: LoadedEvent,
  registrations: Array<Pick<EventRegistration, "status" | "checkedInAt" | "feeStatus">>,
  nowIso: string
): OrganizerEvent {
  const event = normalizeEventDetails(loaded.contest.event);
  return {
    ...loaded.contest,
    event,
    phase: computeEventPhase({ ...loaded.contest, event }, nowIso),
    announcements: loaded.announcements,
    registrationStats: summarizeRegistrations(registrations, event.capacity),
    prizeSummary: summarizePrizes(event.prizes),
  };
}

type StatRow = Pick<EventRegistration, "status" | "checkedInAt" | "feeStatus"> & { userId?: string };

/** Registration rows for many events in one read, for the overview counters. */
async function loadStatRows(events: LoadedEvent[]): Promise<Map<string, StatRow[]>> {
  const bySlug = new Map<string, StatRow[]>(events.map((e) => [e.ref.slug, []]));
  if (events.length === 0) return bySlug;

  const supabase = supabaseOrNull();
  if (supabase) {
    const slugById = new Map(events.map((e) => [e.ref.id!, e.ref.slug]));
    const { data } = await supabase
      .from("event_registrations")
      .select("contest_id, user_id, status, checked_in_at, fee_status")
      .in("contest_id", [...slugById.keys()])
      .limit(50000);
    for (const row of (data ?? []) as Row[]) {
      const slug = slugById.get(String(row.contest_id));
      if (!slug) continue;
      bySlug.get(slug)!.push({
        userId: row.user_id ? String(row.user_id) : undefined,
        status: String(row.status) as RegistrationStatus,
        checkedInAt: row.checked_in_at ? String(row.checked_in_at) : undefined,
        feeStatus: String(row.fee_status) as FeeStatus,
      });
    }
  } else {
    for (const row of readDb().eventRegistrations) {
      bySlug.get(row.contestSlug)?.push(row);
    }
  }

  // Entrants without a ledger row are confirmed platform registrations.
  for (const loaded of events) {
    const rows = bySlug.get(loaded.ref.slug)!;
    const inLedger = new Set(rows.map((r) => r.userId).filter(Boolean));
    for (const userId of loaded.contest.registeredUserIds) {
      if (!inLedger.has(userId)) rows.push({ userId, status: "confirmed", feeStatus: "not_required" });
    }
  }
  return bySlug;
}

export interface OrganizerOverview {
  organizer: { id: string; username: string; displayName: string; roles: string[] };
  events: OrganizerEvent[];
  auditLogs: StoredAuditLog[];
  generatedAt: string;
}

export async function getOrganizerOverview(user: {
  id: string;
  username: string;
  displayName: string;
  roles: RoleName[];
}): Promise<OrganizerOverview> {
  const actor = toOrganizerActor(user);
  const nowIso = new Date().toISOString();
  const [events, logs] = await Promise.all([loadEvents(actor), listAuditLogs()]);
  const statRows = await loadStatRows(events);
  const ownSlugs = new Set(events.map((e) => e.ref.slug));
  return {
    organizer: { id: user.id, username: user.username, displayName: user.displayName, roles: user.roles },
    events: events.map((loaded) => describe(loaded, statRows.get(loaded.ref.slug) ?? [], nowIso)),
    auditLogs: logs
      .filter(
        (log) =>
          log.targetType === "contest" &&
          (actor.isPlatformAdmin || ownSlugs.has(log.targetId) || log.actorId === actor.id)
      )
      .slice(0, 40)
      // Only what the activity list shows: no IP addresses, user agents or state snapshots.
      .map(({ id, actorId, action, targetType, targetId, metadata, createdAt }) => ({
        id,
        actorId,
        action,
        targetType,
        targetId,
        metadata,
        createdAt,
      })),
    generatedAt: nowIso,
  };
}

async function describeOne(loaded: LoadedEvent): Promise<OrganizerEvent> {
  const registrations = await listRegistrations(loaded.ref);
  return describe(loaded, registrations, new Date().toISOString());
}

async function audit(actor: OrganizerActor, action: string, slug: string, metadata: Record<string, unknown> = {}) {
  await writeAuditLog({ actorId: actor.id, action, targetType: "contest", targetId: slug, metadata });
}

// ---------------------------------------------------------------------------
// Events: create, update, delete, duplicate
// ---------------------------------------------------------------------------

export interface EventInput {
  slug: string;
  title: string;
  description: string;
  contestType: StoredContest["contestType"];
  visibility: StoredContest["visibility"];
  status: "draft" | "published";
  organizationName?: string;
  timezone?: string;
  minTeamSize?: number;
  maxTeamSize?: number;
  eligibility?: string;
  rules?: string;
  scoringMethod?: StoredContest["scoringMethod"];
  fairPlay?: Partial<ContestFairPlayConfig>;
  startsAt: string;
  endsAt: string;
  challengeSlugs: string[];
  event?: Record<string, unknown>;
}

export type EventPatch = Partial<Omit<EventInput, "slug" | "status">> & {
  status?: NonNullable<StoredContest["status"]>;
};

function assertKnownChallenges(slugs: string[]) {
  const unknown = slugs.filter((slug) => !getPublicChallengeBySlug(slug));
  if (unknown.length > 0) {
    throw new ConsinzoError(
      "UNKNOWN_CHALLENGE",
      `These challenges are not published: ${unknown.slice(0, 5).join(", ")}.`,
      400
    );
  }
}

/** Everything that must hold before an event is visible to participants. */
function publishBlockers(contest: StoredContest): string[] {
  const event = normalizeEventDetails(contest.event);
  const blockers = validateSchedule({
    startsAt: contest.startsAt,
    endsAt: contest.endsAt,
    schedule: event.schedule,
  })
    .filter((issue) => issue.level === "error")
    .map((issue) => issue.message);

  if (EVENT_KIND_PRESETS[event.kind].requiresChallenges && contest.challengeSlugs.length === 0) {
    blockers.push(`A ${EVENT_KIND_PRESETS[event.kind].label.toLowerCase()} needs at least one challenge.`);
  }
  if (event.format !== "online" && !event.venue.name && !event.venue.city && !event.venue.addressLine) {
    blockers.push("An in-person event needs a venue.");
  }
  if ((contest.minTeamSize ?? 1) > (contest.maxTeamSize ?? 4)) {
    blockers.push("Minimum team size cannot be larger than the maximum.");
  }
  if (contest.timezone && !isValidTimeZone(contest.timezone)) {
    blockers.push(`"${contest.timezone}" is not a known time zone.`);
  }
  blockers.push(...validatePrizes(event.prizes));
  return blockers;
}

function assertPublishable(contest: StoredContest) {
  const blockers = publishBlockers(contest);
  if (blockers.length > 0) {
    throw new ConsinzoError("EVENT_NOT_READY", `Cannot publish yet. ${blockers.join(" ")}`, 400);
  }
}

function assertSaveable(contest: StoredContest) {
  if (!(Date.parse(contest.endsAt) > Date.parse(contest.startsAt))) {
    throw new ConsinzoError("INVALID_SCHEDULE", "The event must end after it starts.", 400);
  }
  if ((contest.minTeamSize ?? 1) > (contest.maxTeamSize ?? 4)) {
    throw new ConsinzoError("INVALID_TEAM_SIZE", "Minimum team size cannot be larger than the maximum.", 400);
  }
  if (contest.timezone && !isValidTimeZone(contest.timezone)) {
    throw new ConsinzoError("INVALID_TIMEZONE", `"${contest.timezone}" is not a known time zone.`, 400);
  }
}

export async function createEvent(actor: OrganizerActor, input: EventInput): Promise<OrganizerEvent> {
  const draft: StoredContest = {
    slug: input.slug,
    title: input.title.trim(),
    description: input.description.trim(),
    contestType: input.contestType,
    visibility: input.visibility,
    status: input.status,
    organizationName: input.organizationName?.trim() || undefined,
    timezone: input.timezone ?? "UTC",
    minTeamSize: input.minTeamSize ?? 1,
    maxTeamSize: input.maxTeamSize ?? 4,
    eligibility: input.eligibility?.trim() || undefined,
    rules: input.rules?.trim() || undefined,
    scoringMethod: input.scoringMethod ?? "points",
    fairPlay: normalizeFairPlayConfig(input.fairPlay),
    startsAt: new Date(input.startsAt).toISOString(),
    endsAt: new Date(input.endsAt).toISOString(),
    challengeSlugs: [...new Set(input.challengeSlugs)],
    organizerId: actor.id,
    registeredUserIds: [],
    announcements: [],
    event: normalizeEventDetails(input.event),
  };
  // A new event never starts with winners.
  draft.event!.prizes.awards = [];

  assertSaveable(draft);
  assertKnownChallenges(draft.challengeSlugs);
  if (draft.status === "published") assertPublishable(draft);

  await createContestRecord(draft);
  await audit(actor, "contest.created", draft.slug, {
    status: draft.status,
    kind: draft.event!.kind,
    format: draft.event!.format,
    challengeCount: draft.challengeSlugs.length,
  });
  return describeOne(await loadEvent(actor, draft.slug));
}

const ALLOWED_STATUS_MOVES: Record<NonNullable<StoredContest["status"]>, Array<NonNullable<StoredContest["status"]>>> = {
  draft: ["published", "cancelled", "archived"],
  published: ["paused", "cancelled", "archived", "draft"],
  paused: ["published", "cancelled", "archived"],
  cancelled: ["draft", "archived"],
  archived: ["draft"],
};

async function persistContest(ref: ContestRef, next: StoredContest, changed: Set<string>): Promise<void> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const columns: Record<string, unknown> = {};
    const set = (field: string, column: string, value: unknown) => {
      if (changed.has(field)) columns[column] = value;
    };
    set("title", "title", next.title);
    set("description", "description", next.description);
    set("contestType", "contest_type", next.contestType);
    set("visibility", "visibility", next.visibility);
    set("status", "status", next.status);
    set("organizationName", "organization_name", next.organizationName ?? null);
    set("timezone", "timezone", next.timezone ?? "UTC");
    set("minTeamSize", "min_team_size", next.minTeamSize);
    set("maxTeamSize", "max_team_size", next.maxTeamSize);
    set("eligibility", "eligibility", next.eligibility ?? null);
    set("rules", "rules", next.rules ?? null);
    set("scoringMethod", "scoring_method", next.scoringMethod);
    set("fairPlay", "fair_play", next.fairPlay);
    set("startsAt", "starts_at", next.startsAt);
    set("endsAt", "ends_at", next.endsAt);
    set("event", "event_details", next.event);

    if (Object.keys(columns).length > 0) {
      if (changed.has("event")) columns.updated_at = new Date().toISOString();
      const { error } = await supabase.from("contests").update(columns).eq("id", ref.id!);
      if (error) {
        if (/event_details|updated_at/.test(error.message)) {
          throw new ConsinzoError(
            "MIGRATION_REQUIRED",
            "Event details need database migration 0020. Apply it and try again.",
            503
          );
        }
        throw new ConsinzoError("CONTEST_UPDATE_FAILED", error.message, 400);
      }
    }

    if (changed.has("challengeSlugs")) {
      const { data: challengeRows } = next.challengeSlugs.length
        ? await supabase.from("challenges").select("id, slug").in("slug", next.challengeSlugs)
        : { data: [] as Array<{ id: string; slug: string }> };
      const idBySlug = new Map((challengeRows ?? []).map((c) => [String(c.slug), String(c.id)]));
      await supabase.from("contest_challenges").delete().eq("contest_id", ref.id!);
      const rows = next.challengeSlugs
        .map((slug, index) => ({ contest_id: ref.id!, challenge_id: idBySlug.get(slug), display_order: index + 1 }))
        .filter((row) => row.challenge_id);
      if (rows.length > 0) {
        const { error } = await supabase.from("contest_challenges").insert(rows);
        if (error) throw new ConsinzoError("CONTEST_UPDATE_FAILED", error.message, 400);
      }
    }
    return;
  }

  const db = readDb();
  const index = db.contests.findIndex((c) => c.slug === ref.slug);
  if (index === -1) throw new ConsinzoError("NOT_FOUND", "Event not found.", 404);
  // Entrants and announcements are written elsewhere; keep whatever is stored now.
  const current = db.contests[index]!;
  const { participantCount: _participantCount, ...plain } = next as ContestWithCount;
  db.contests[index] = {
    ...plain,
    registeredUserIds: current.registeredUserIds,
    announcements: current.announcements,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
}

export async function updateEvent(actor: OrganizerActor, slug: string, patch: EventPatch): Promise<OrganizerEvent> {
  const loaded = await loadEvent(actor, slug);
  const before = loaded.contest;
  const beforeEvent = normalizeEventDetails(before.event);
  const nowIso = new Date().toISOString();
  const changed = new Set<string>();
  const next: ContestWithCount = { ...before, event: beforeEvent };

  const assign = <K extends keyof StoredContest>(key: K, value: StoredContest[K] | undefined) => {
    if (value === undefined) return;
    if (JSON.stringify(next[key]) === JSON.stringify(value)) return;
    next[key] = value as ContestWithCount[K];
    changed.add(key);
  };

  assign("title", patch.title?.trim());
  assign("description", patch.description?.trim());
  assign("contestType", patch.contestType);
  assign("visibility", patch.visibility);
  if (patch.organizationName !== undefined) {
    const value = patch.organizationName.trim() || undefined;
    if (value !== next.organizationName) {
      next.organizationName = value;
      changed.add("organizationName");
    }
  }
  assign("timezone", patch.timezone);
  assign("minTeamSize", patch.minTeamSize);
  assign("maxTeamSize", patch.maxTeamSize);
  if (patch.eligibility !== undefined) {
    const value = patch.eligibility.trim() || undefined;
    if (value !== next.eligibility) {
      next.eligibility = value;
      changed.add("eligibility");
    }
  }
  if (patch.rules !== undefined) {
    const value = patch.rules.trim() || undefined;
    if (value !== next.rules) {
      next.rules = value;
      changed.add("rules");
    }
  }
  assign("scoringMethod", patch.scoringMethod);
  if (patch.fairPlay) {
    assign("fairPlay", normalizeFairPlayConfig({ ...before.fairPlay, ...patch.fairPlay }));
  }
  assign("startsAt", patch.startsAt ? new Date(patch.startsAt).toISOString() : undefined);
  assign("endsAt", patch.endsAt ? new Date(patch.endsAt).toISOString() : undefined);
  assign("challengeSlugs", patch.challengeSlugs ? [...new Set(patch.challengeSlugs)] : undefined);
  if (patch.event) {
    assign("event", normalizeEventDetails({ ...beforeEvent, ...patch.event }));
  }

  // Once people are competing, the things that decide their score stay fixed.
  const underway =
    (before.status ?? "published") === "published" && nowIso >= before.startsAt && before.participantCount > 0;
  if (underway) {
    const locked = (["startsAt", "challengeSlugs", "scoringMethod"] as const).filter((f) => changed.has(f));
    if (locked.length > 0) {
      throw new ConsinzoError(
        "EVENT_UNDERWAY",
        "This event has started with participants, so its start time, challenges and scoring method can no longer change. Pause it first if you need to stop it.",
        409
      );
    }
  }

  if (patch.status && patch.status !== (before.status ?? "published")) {
    const from = before.status ?? "published";
    if (!ALLOWED_STATUS_MOVES[from].includes(patch.status)) {
      throw new ConsinzoError("INVALID_STATUS_CHANGE", `An event cannot go from ${from} to ${patch.status}.`, 400);
    }
    if (patch.status === "draft" && from === "published" && before.participantCount > 0) {
      throw new ConsinzoError(
        "EVENT_HAS_PARTICIPANTS",
        "This event has registered participants. Pause or cancel it instead of moving it back to draft.",
        409
      );
    }
    next.status = patch.status;
    changed.add("status");
  }

  if (changed.size === 0) return describeOne(loaded);

  assertSaveable(next);
  if (changed.has("challengeSlugs")) assertKnownChallenges(next.challengeSlugs);
  if (changed.has("event")) {
    const problems = validatePrizes(next.event!.prizes);
    if (problems.length > 0) throw new ConsinzoError("INVALID_PRIZES", problems.join(" "), 400);
  }
  // Publishing checks everything; so does editing an event that is already public.
  if (next.status === "published") assertPublishable(next);

  await persistContest(loaded.ref, next, changed);
  await audit(actor, changed.size === 1 && changed.has("status") ? "contest.status_changed" : "contest.updated", slug, {
    fields: [...changed],
    ...(changed.has("status") ? { from: before.status ?? "published", to: next.status } : {}),
  });
  return describeOne(await loadEvent(actor, slug));
}

export async function deleteEvent(actor: OrganizerActor, slug: string): Promise<void> {
  const loaded = await loadEvent(actor, slug);
  const status = loaded.contest.status ?? "published";
  const registrations = await listRegistrations(loaded.ref);
  const active = registrations.filter((r) => r.status !== "cancelled").length;
  if (active > 0 && status !== "draft" && status !== "cancelled" && status !== "archived") {
    throw new ConsinzoError(
      "EVENT_HAS_PARTICIPANTS",
      `This event has ${active} ${active === 1 ? "registration" : "registrations"}. Cancel or archive it before deleting.`,
      409
    );
  }

  const supabase = supabaseOrNull();
  if (supabase) {
    // Teams, entries, scores, announcements and registrations cascade from the contest row.
    const { error } = await supabase.from("contests").delete().eq("id", loaded.ref.id!);
    if (error) throw new ConsinzoError("CONTEST_DELETE_FAILED", error.message, 400);
  } else {
    const db = readDb();
    db.contests = db.contests.filter((c) => c.slug !== slug);
    db.teams = db.teams.filter((t) => t.contestSlug !== slug);
    db.contestScores = db.contestScores.filter((s) => s.contestSlug !== slug);
    db.contestPlagiarismFlags = db.contestPlagiarismFlags.filter((f) => f.contestSlug !== slug);
    db.contestDisqualifications = db.contestDisqualifications.filter((d) => d.contestSlug !== slug);
    db.eventRegistrations = db.eventRegistrations.filter((r) => r.contestSlug !== slug);
    writeDb(db);
  }
  await audit(actor, "contest.deleted", slug, { title: loaded.contest.title, registrations: registrations.length });
}

async function slugExists(slug: string): Promise<boolean> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const { data } = await supabase.from("contests").select("id").eq("slug", slug).maybeSingle();
    return Boolean(data);
  }
  return readDb().contests.some((c) => c.slug === slug);
}

export async function duplicateEvent(
  actor: OrganizerActor,
  slug: string,
  options: { title?: string; slug?: string; startsAt?: string } = {}
): Promise<OrganizerEvent> {
  const { contest } = await loadEvent(actor, slug);
  const sourceEvent = normalizeEventDetails(contest.event);

  const title = (options.title?.trim() || `${contest.title} (copy)`).slice(0, 120);
  let nextSlug = options.slug ? slugify(options.slug) : slugify(`${contest.slug}-copy`);
  if (!nextSlug) nextSlug = `event-${crypto.randomBytes(3).toString("hex")}`;
  if (options.slug) {
    if (await slugExists(nextSlug)) {
      throw new ConsinzoError("SLUG_TAKEN", "Another event already uses this URL slug. Choose a different one.", 409);
    }
  } else {
    const base = nextSlug.slice(0, 72);
    for (let n = 2; await slugExists(nextSlug); n++) nextSlug = `${base}-${n}`;
  }

  // Keep the original weekday and time of day: move forward by whole weeks into the future.
  const originalStart = Date.parse(contest.startsAt);
  let deltaMs: number;
  if (options.startsAt) {
    deltaMs = Date.parse(options.startsAt) - originalStart;
  } else {
    const week = 7 * 86_400_000;
    const weeks = Math.max(1, Math.ceil((Date.now() + 86_400_000 - originalStart) / week));
    deltaMs = weeks * week;
  }
  if (!Number.isFinite(deltaMs)) throw new ConsinzoError("INVALID_SCHEDULE", "Choose a valid start date.", 400);
  const shifted = shiftEventDates(sourceEvent, deltaMs);

  return createEvent(actor, {
    slug: nextSlug,
    title,
    description: contest.description,
    contestType: contest.contestType,
    visibility: contest.visibility,
    status: "draft",
    organizationName: contest.organizationName,
    timezone: contest.timezone,
    minTeamSize: contest.minTeamSize,
    maxTeamSize: contest.maxTeamSize,
    eligibility: contest.eligibility,
    rules: contest.rules,
    scoringMethod: contest.scoringMethod,
    fairPlay: contest.fairPlay,
    startsAt: new Date(originalStart + deltaMs).toISOString(),
    endsAt: new Date(Date.parse(contest.endsAt) + deltaMs).toISOString(),
    challengeSlugs: contest.challengeSlugs,
    event: { ...shifted, prizes: { ...shifted.prizes, awards: [] } },
  });
}

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------

export async function createAnnouncement(
  actor: OrganizerActor,
  slug: string,
  input: { title: string; body: string }
): Promise<ContestAnnouncement> {
  const loaded = await loadEvent(actor, slug);
  const announcement: ContestAnnouncement = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    body: input.body.trim(),
    createdAt: new Date().toISOString(),
  };
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase.from("contest_announcements").insert({
      id: announcement.id,
      contest_id: loaded.ref.id!,
      author_id: actor.id,
      title: announcement.title,
      body: announcement.body,
      created_at: announcement.createdAt,
    });
    if (error) throw new ConsinzoError("ANNOUNCEMENT_CREATE_FAILED", error.message, 400);
  } else {
    const db = readDb();
    const contest = db.contests.find((c) => c.slug === slug)!;
    contest.announcements = [announcement, ...(contest.announcements ?? [])];
    writeDb(db);
  }
  await audit(actor, "contest.announcement_posted", slug, { title: announcement.title });
  return announcement;
}

export async function updateAnnouncement(
  actor: OrganizerActor,
  slug: string,
  id: string,
  input: { title: string; body: string }
): Promise<ContestAnnouncement> {
  const loaded = await loadEvent(actor, slug);
  const existing = loaded.announcements.find((a) => a.id === id);
  if (!existing) throw new ConsinzoError("NOT_FOUND", "Announcement not found.", 404);
  const updated = { ...existing, title: input.title.trim(), body: input.body.trim() };
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase
      .from("contest_announcements")
      .update({ title: updated.title, body: updated.body })
      .eq("id", id)
      .eq("contest_id", loaded.ref.id!);
    if (error) throw new ConsinzoError("ANNOUNCEMENT_UPDATE_FAILED", error.message, 400);
  } else {
    const db = readDb();
    const contest = db.contests.find((c) => c.slug === slug)!;
    contest.announcements = (contest.announcements ?? []).map((a) => (a.id === id ? updated : a));
    writeDb(db);
  }
  await audit(actor, "contest.announcement_edited", slug, { title: updated.title });
  return updated;
}

export async function deleteAnnouncement(actor: OrganizerActor, slug: string, id: string): Promise<void> {
  const loaded = await loadEvent(actor, slug);
  const existing = loaded.announcements.find((a) => a.id === id);
  if (!existing) throw new ConsinzoError("NOT_FOUND", "Announcement not found.", 404);
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase
      .from("contest_announcements")
      .delete()
      .eq("id", id)
      .eq("contest_id", loaded.ref.id!);
    if (error) throw new ConsinzoError("ANNOUNCEMENT_DELETE_FAILED", error.message, 400);
  } else {
    const db = readDb();
    const contest = db.contests.find((c) => c.slug === slug)!;
    contest.announcements = (contest.announcements ?? []).filter((a) => a.id !== id);
    writeDb(db);
  }
  await audit(actor, "contest.announcement_deleted", slug, { title: existing.title });
}

// ---------------------------------------------------------------------------
// Prizes
// ---------------------------------------------------------------------------

async function writePrizes(loaded: LoadedEvent, prizes: EventPrizes): Promise<void> {
  const event = { ...normalizeEventDetails(loaded.contest.event), prizes };
  await persistContest(loaded.ref, { ...loaded.contest, event }, new Set(["event"]));
}

/** Replaces the prize pool: tiers and allotted awards. */
export async function saveEventPrizes(
  actor: OrganizerActor,
  slug: string,
  input: unknown
): Promise<OrganizerEvent> {
  const loaded = await loadEvent(actor, slug);
  const before = normalizeEventDetails(loaded.contest.event).prizes;
  const beforeById = new Map(before.awards.map((a) => [a.id, a]));
  const nowIso = new Date().toISOString();

  const prizes = normalizeEventDetails({ prizes: input }).prizes;
  prizes.awards = prizes.awards.map((award) => {
    const previous = beforeById.get(award.id);
    return {
      ...award,
      // The server owns these timestamps.
      allottedAt: previous?.allottedAt ?? nowIso,
      paidAt: award.status === "paid" ? (previous?.paidAt ?? nowIso) : undefined,
    };
  });

  const problems = validatePrizes(prizes);
  if (problems.length > 0) throw new ConsinzoError("INVALID_PRIZES", problems.join(" "), 400);

  await writePrizes(loaded, prizes);
  const summary = summarizePrizes(prizes);
  await audit(actor, "contest.prizes_updated", slug, {
    currency: prizes.currency,
    pool: summary.pool,
    allotted: summary.allotted,
    paid: summary.paid,
    tiers: prizes.tiers.length,
    awards: prizes.awards.length,
  });
  return describeOne(await loadEvent(actor, slug));
}

/** Fills open prize slots from the live standings, best first. */
export async function allotPrizesFromStandings(
  actor: OrganizerActor,
  slug: string,
  basis: "participant" | "team"
): Promise<{ event: OrganizerEvent; added: number }> {
  const loaded = await loadEvent(actor, slug);
  const prizes = normalizeEventDetails(loaded.contest.event).prizes;
  if (prizes.tiers.length === 0) {
    throw new ConsinzoError("NO_PRIZE_TIERS", "Add at least one prize tier first.", 400);
  }
  const details = await getContestDetailsAndStandings(slug);
  const ranked: RankedRecipient[] =
    basis === "team"
      ? (details?.teams ?? [])
          .filter((t) => t.teamScore > 0)
          .map((t) => ({ recipientType: "team" as const, recipientKey: t.name, recipientLabel: t.name }))
      : (details?.standings ?? [])
          .filter((s) => !s.disqualified && s.totalScore > 0)
          .map((s) => ({
            recipientType: "participant" as const,
            recipientKey: s.username,
            recipientLabel: s.displayName || s.username,
          }));
  if (ranked.length === 0) {
    throw new ConsinzoError(
      "NO_STANDINGS",
      basis === "team"
        ? "No team has scored yet, so there is nothing to allot from."
        : "Nobody has scored yet, so there is nothing to allot from.",
      400
    );
  }

  const awards = allotPrizesFromRanking(prizes, ranked, new Date().toISOString(), () => crypto.randomUUID());
  const added = awards.length - prizes.awards.length;
  if (added > 0) {
    await writePrizes(loaded, { ...prizes, awards });
    await audit(actor, "contest.prizes_allotted", slug, { basis, added });
  }
  return { event: await describeOne(await loadEvent(actor, slug)), added };
}

// ---------------------------------------------------------------------------
// Registrations
// ---------------------------------------------------------------------------

export interface RegistrationPage {
  rows: EventRegistration[];
  total: number;
  page: number;
  pageSize: number;
  stats: RegistrationStats;
}

export async function listEventRegistrations(
  actor: OrganizerActor,
  slug: string,
  options: RegistrationFilter & { page?: number; pageSize?: number } = {}
): Promise<RegistrationPage> {
  const loaded = await loadEvent(actor, slug);
  const all = await listRegistrations(loaded.ref);
  const filtered = filterRegistrations(all, options).reverse();
  const pageSize = Math.min(200, Math.max(1, Math.round(options.pageSize ?? 50)));
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(lastPage, Math.max(1, Math.round(options.page ?? 1)));
  return {
    rows: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
    stats: summarizeRegistrations(all, normalizeEventDetails(loaded.contest.event).capacity),
  };
}

export async function exportEventRegistrations(
  actor: OrganizerActor,
  slug: string,
  filter: RegistrationFilter = {}
): Promise<EventRegistration[]> {
  const loaded = await loadEvent(actor, slug);
  await audit(actor, "contest.registrations_exported", slug);
  return filterRegistrations(await listRegistrations(loaded.ref), filter);
}

export interface RegistrationInput {
  fullName: string;
  email?: string;
  phone?: string;
  organization?: string;
  teamName?: string;
  role?: AttendeeRole;
  status?: RegistrationStatus;
  feeStatus?: FeeStatus;
  source?: RegistrationSource;
  notes?: string;
  /** Links the attendee to a platform account, so a confirmed seat can also compete. */
  username?: string;
  checkedIn?: boolean;
}

function clean(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function assertSeat(capacity: number | undefined, confirmed: number, adding = 1) {
  if (capacity !== undefined && confirmed + adding > capacity) {
    throw new ConsinzoError(
      "EVENT_FULL",
      `This event is at capacity (${capacity}). Add the attendee to the waitlist, or raise the capacity.`,
      409
    );
  }
}

function findDuplicate(rows: EventRegistration[], candidate: { email?: string; userId?: string }, ignoreId?: string) {
  return rows.find(
    (row) =>
      row.id !== ignoreId &&
      ((candidate.userId && row.userId === candidate.userId) ||
        (candidate.email && row.email?.toLowerCase() === candidate.email.toLowerCase()))
  );
}

export async function createRegistration(
  actor: OrganizerActor,
  slug: string,
  input: RegistrationInput
): Promise<EventRegistration> {
  const loaded = await loadEvent(actor, slug);
  const event = normalizeEventDetails(loaded.contest.event);
  const all = await listRegistrations(loaded.ref);
  const nowIso = new Date().toISOString();

  let userId: string | undefined;
  let username: string | undefined;
  if (clean(input.username)) {
    const user = await findPlatformUser(input.username!);
    if (!user) {
      throw new ConsinzoError("USER_NOT_FOUND", `No platform account is named "${input.username!.trim()}".`, 404);
    }
    userId = user.userId;
    username = user.username;
  }

  const email = clean(input.email)?.toLowerCase();
  const duplicate = findDuplicate(all, { email, userId });
  if (duplicate) {
    throw new ConsinzoError(
      "REGISTRATION_EXISTS",
      `${duplicate.fullName} is already on the list for this event (${duplicate.status}).`,
      409
    );
  }

  const checkedIn = Boolean(input.checkedIn);
  const status: RegistrationStatus = checkedIn ? "confirmed" : (input.status ?? "confirmed");
  if (status === "confirmed") assertSeat(event.capacity, countConfirmed(all));

  const row: EventRegistration = {
    id: crypto.randomUUID(),
    contestSlug: slug,
    userId,
    username,
    fullName: input.fullName.trim(),
    email,
    phone: clean(input.phone),
    organization: clean(input.organization),
    teamName: clean(input.teamName),
    role: input.role ?? "participant",
    status,
    feeStatus: input.feeStatus ?? (event.entryFee ? "pending" : "not_required"),
    source: input.source ?? (checkedIn ? "walk_in" : "manual"),
    ticketCode: newTicketCode(),
    checkedInAt: checkedIn ? nowIso : undefined,
    notes: clean(input.notes),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await insertLedgerRows(loaded.ref, [row], actor.id);
  if (userId && status === "confirmed") await addEntries(loaded.ref, [userId]);
  await audit(actor, "contest.registration_added", slug, { status, source: row.source, role: row.role });
  return row;
}

export type RegistrationPatch = Partial<Omit<RegistrationInput, "username" | "source">>;

/** Applies a patch to one row, in memory. Seat checks are the caller's job. */
function applyRegistrationPatch(row: EventRegistration, patch: RegistrationPatch, nowIso: string): EventRegistration {
  const next: EventRegistration = { ...row, updatedAt: nowIso };
  if (patch.fullName !== undefined) next.fullName = patch.fullName.trim() || row.fullName;
  if (patch.email !== undefined) next.email = clean(patch.email)?.toLowerCase();
  if (patch.phone !== undefined) next.phone = clean(patch.phone);
  if (patch.organization !== undefined) next.organization = clean(patch.organization);
  if (patch.teamName !== undefined) next.teamName = clean(patch.teamName);
  if (patch.notes !== undefined) next.notes = clean(patch.notes);
  if (patch.role) next.role = patch.role;
  if (patch.feeStatus) next.feeStatus = patch.feeStatus;
  if (patch.status) next.status = patch.status;
  if (patch.checkedIn === true) {
    if (next.status !== "confirmed") {
      throw new ConsinzoError(
        "NOT_CONFIRMED",
        `${next.fullName} is ${next.status}. Confirm the registration before checking in.`,
        409
      );
    }
    next.checkedInAt = row.checkedInAt ?? nowIso;
  } else if (patch.checkedIn === false || next.status !== "confirmed") {
    next.checkedInAt = undefined;
  }
  return next;
}

/** Saves changed rows, creating ledger rows for platform entrants that had none. */
async function saveRegistrationChanges(
  ref: ContestRef,
  actor: OrganizerActor,
  changes: Array<{ before: EventRegistration; after: EventRegistration }>
): Promise<EventRegistration[]> {
  const toInsert: EventRegistration[] = [];
  const toUpdate: EventRegistration[] = [];
  const addUsers: string[] = [];
  const removeUsers: string[] = [];
  const saved: EventRegistration[] = [];

  for (const { before, after } of changes) {
    let row = after;
    if (before.id.startsWith(PLATFORM_ROW_PREFIX)) {
      row = { ...after, id: crypto.randomUUID() };
      toInsert.push(row);
    } else {
      toUpdate.push(row);
    }
    if (row.userId) {
      if (row.status === "confirmed" && before.status !== "confirmed") addUsers.push(row.userId);
      if (row.status !== "confirmed" && before.status === "confirmed") removeUsers.push(row.userId);
    }
    saved.push(row);
  }

  await insertLedgerRows(ref, toInsert, actor.id);
  await updateLedgerRows(ref, toUpdate);
  await addEntries(ref, addUsers);
  await removeEntries(ref, removeUsers);
  return saved;
}

export async function updateRegistration(
  actor: OrganizerActor,
  slug: string,
  id: string,
  patch: RegistrationPatch
): Promise<EventRegistration> {
  const loaded = await loadEvent(actor, slug);
  const event = normalizeEventDetails(loaded.contest.event);
  const all = await listRegistrations(loaded.ref);
  const before = all.find((r) => r.id === id);
  if (!before) throw new ConsinzoError("NOT_FOUND", "Registration not found.", 404);

  const after = applyRegistrationPatch(before, patch, new Date().toISOString());
  if (after.email && after.email !== before.email) {
    const duplicate = findDuplicate(all, { email: after.email }, id);
    if (duplicate) {
      throw new ConsinzoError("REGISTRATION_EXISTS", `${duplicate.fullName} already uses that email for this event.`, 409);
    }
  }
  if (after.status === "confirmed" && before.status !== "confirmed") {
    assertSeat(event.capacity, countConfirmed(all));
  }

  const [saved] = await saveRegistrationChanges(loaded.ref, actor, [{ before, after }]);
  await audit(actor, "contest.registration_updated", slug, {
    fields: Object.keys(patch),
    ...(after.status !== before.status ? { from: before.status, to: after.status } : {}),
  });
  return saved!;
}

export async function deleteRegistration(actor: OrganizerActor, slug: string, id: string): Promise<void> {
  const { removed } = await bulkUpdateRegistrations(actor, slug, [id], "delete");
  if (removed === 0) throw new ConsinzoError("NOT_FOUND", "Registration not found.", 404);
}

export const BULK_ACTIONS = [
  "confirm",
  "waitlist",
  "cancel",
  "check_in",
  "undo_check_in",
  "mark_paid",
  "delete",
] as const;
export type BulkAction = (typeof BULK_ACTIONS)[number];

export interface BulkResult {
  updated: number;
  removed: number;
  skipped: Array<{ id: string; fullName: string; reason: string }>;
}

export async function bulkUpdateRegistrations(
  actor: OrganizerActor,
  slug: string,
  ids: string[],
  action: BulkAction
): Promise<BulkResult> {
  const loaded = await loadEvent(actor, slug);
  const event = normalizeEventDetails(loaded.contest.event);
  const all = await listRegistrations(loaded.ref);
  const wanted = new Set(ids);
  const targets = all.filter((r) => wanted.has(r.id));
  const nowIso = new Date().toISOString();
  const result: BulkResult = { updated: 0, removed: 0, skipped: [] };

  if (action === "delete") {
    const ledgerIds = targets.filter((r) => !r.id.startsWith(PLATFORM_ROW_PREFIX)).map((r) => r.id);
    const userIds = targets.filter((r) => r.userId && r.status === "confirmed").map((r) => r.userId!);
    await deleteLedgerRows(loaded.ref, ledgerIds);
    await removeEntries(loaded.ref, userIds);
    result.removed = targets.length;
    if (targets.length > 0) await audit(actor, "contest.registration_removed", slug, { count: targets.length });
    return result;
  }

  const patch: RegistrationPatch =
    action === "confirm"
      ? { status: "confirmed" }
      : action === "waitlist"
        ? { status: "waitlisted" }
        : action === "cancel"
          ? { status: "cancelled" }
          : action === "check_in"
            ? { checkedIn: true }
            : action === "undo_check_in"
              ? { checkedIn: false }
              : { feeStatus: "paid" };

  let confirmed = countConfirmed(all);
  const changes: Array<{ before: EventRegistration; after: EventRegistration }> = [];
  for (const before of targets) {
    try {
      const after = applyRegistrationPatch(before, patch, nowIso);
      if (after.status === "confirmed" && before.status !== "confirmed") {
        assertSeat(event.capacity, confirmed);
        confirmed += 1;
      } else if (after.status !== "confirmed" && before.status === "confirmed") {
        confirmed -= 1;
      }
      const unchanged =
        after.status === before.status &&
        after.checkedInAt === before.checkedInAt &&
        after.feeStatus === before.feeStatus;
      if (!unchanged) changes.push({ before, after });
    } catch (err) {
      result.skipped.push({
        id: before.id,
        fullName: before.fullName,
        reason: err instanceof ConsinzoError ? err.message : "Could not update this registration.",
      });
    }
  }

  await saveRegistrationChanges(loaded.ref, actor, changes);
  result.updated = changes.length;
  if (changes.length > 0) {
    await audit(actor, "contest.registrations_bulk_updated", slug, { action, count: changes.length });
  }
  return result;
}

/** Confirms waitlisted attendees, oldest first, while seats remain. */
export async function promoteWaitlist(actor: OrganizerActor, slug: string): Promise<BulkResult> {
  const loaded = await loadEvent(actor, slug);
  const event = normalizeEventDetails(loaded.contest.event);
  const all = await listRegistrations(loaded.ref);
  const waiting = all.filter((r) => r.status === "waitlisted");
  const seats = event.capacity === undefined ? waiting.length : Math.max(0, event.capacity - countConfirmed(all));
  const ids = waiting.slice(0, seats).map((r) => r.id);
  if (ids.length === 0) return { updated: 0, removed: 0, skipped: [] };
  return bulkUpdateRegistrations(actor, slug, ids, "confirm");
}

export interface ImportResult {
  added: number;
  waitlisted: number;
  duplicates: number;
}

/** Adds many attendees at once. People beyond capacity go to the waitlist. */
export async function importRegistrations(
  actor: OrganizerActor,
  slug: string,
  attendees: ImportedAttendee[]
): Promise<ImportResult> {
  const loaded = await loadEvent(actor, slug);
  const event = normalizeEventDetails(loaded.contest.event);
  const all = await listRegistrations(loaded.ref);
  const nowMs = Date.now();
  const knownEmails = new Set(all.map((r) => r.email?.toLowerCase()).filter(Boolean));
  let confirmed = countConfirmed(all);
  const result: ImportResult = { added: 0, waitlisted: 0, duplicates: 0 };
  const rows: EventRegistration[] = [];

  attendees.forEach((attendee, index) => {
    const email = clean(attendee.email)?.toLowerCase();
    if (email && knownEmails.has(email)) {
      result.duplicates += 1;
      return;
    }
    if (email) knownEmails.add(email);
    const hasSeat = event.capacity === undefined || confirmed < event.capacity;
    if (hasSeat) confirmed += 1;
    else result.waitlisted += 1;
    // One millisecond apart and ending now, so the import keeps its order in the list.
    const at = new Date(nowMs - (attendees.length - 1 - index)).toISOString();
    rows.push({
      id: crypto.randomUUID(),
      contestSlug: slug,
      fullName: attendee.fullName.trim(),
      email,
      phone: clean(attendee.phone),
      organization: clean(attendee.organization),
      teamName: clean(attendee.teamName),
      role: attendee.role ?? "participant",
      status: hasSeat ? "confirmed" : "waitlisted",
      feeStatus: event.entryFee ? "pending" : "not_required",
      source: "import",
      ticketCode: newTicketCode(),
      notes: clean(attendee.notes),
      createdAt: at,
      updatedAt: at,
    });
  });

  await insertLedgerRows(loaded.ref, rows, actor.id);
  result.added = rows.length;
  if (rows.length > 0) {
    await audit(actor, "contest.registrations_imported", slug, { ...result });
  }
  return result;
}

// Re-exported for tests that build an attendee list without a database.
export { mergeRegistrations };
export type { Entrant };
