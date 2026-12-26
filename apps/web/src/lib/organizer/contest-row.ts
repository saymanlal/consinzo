import { normalizeFairPlayConfig } from "../contest-fairness";
import type { ContestFairPlayConfig, StoredContest } from "../store";
import { normalizeEventDetails, toPublicEventDetails } from "./event-model";

type Row = Record<string, unknown>;

function optionalText(value: unknown): string | undefined {
  return value === null || value === undefined || value === "" ? undefined : String(value);
}

/**
 * Maps a `contests` row (with `contest_challenges(challenges(slug))` and
 * `contest_entries(user_id)` embedded) to the shape the rest of the app uses.
 */
export function mapContestRow(c: Row): StoredContest & { participantCount: number } {
  const challengeRows = (c.contest_challenges as Row[] | undefined) ?? [];
  const entryRows = (c.contest_entries as Array<{ user_id: string }> | undefined) ?? [];
  const challengeSlugs = challengeRows
    .slice()
    .sort((a, b) => Number(a.display_order ?? 0) - Number(b.display_order ?? 0))
    .map((cc) => {
      const ch = (Array.isArray(cc.challenges) ? cc.challenges[0] : cc.challenges) as
        | { slug?: string }
        | undefined;
      return ch?.slug ?? "";
    })
    .filter(Boolean);

  return {
    slug: String(c.slug),
    title: String(c.title),
    description: String(c.description),
    contestType: c.contest_type as StoredContest["contestType"],
    visibility: c.visibility as StoredContest["visibility"],
    status: (c.status as StoredContest["status"]) ?? "published",
    organizationName: optionalText(c.organization_name),
    timezone: optionalText(c.timezone) ?? "UTC",
    minTeamSize: Number(c.min_team_size ?? 1),
    maxTeamSize: Number(c.max_team_size ?? 4),
    eligibility: optionalText(c.eligibility),
    rules: optionalText(c.rules),
    scoringMethod: (c.scoring_method as StoredContest["scoringMethod"] | undefined) ?? "points",
    fairPlay: normalizeFairPlayConfig((c.fair_play as Partial<ContestFairPlayConfig> | null) ?? null),
    startsAt: new Date(String(c.starts_at)).toISOString(),
    endsAt: new Date(String(c.ends_at)).toISOString(),
    challengeSlugs,
    organizerId: String(c.organizer_id),
    registeredUserIds: entryRows.map((e) => e.user_id),
    approvalStatus: optionalText(c.approval_status) as StoredContest["approvalStatus"],
    leaderboardFrozen: c.leaderboard_frozen === undefined ? undefined : Boolean(c.leaderboard_frozen),
    endedEarlyAt: optionalText(c.ended_early_at),
    event: normalizeEventDetails(c.event_details),
    createdAt: optionalText(c.created_at),
    updatedAt: optionalText(c.updated_at),
    participantCount: entryRows.length,
  };
}

/** Fills the defaults a locally stored contest may be missing. */
export function hydrateLocalContest(c: StoredContest): StoredContest & { participantCount: number } {
  return {
    ...c,
    status: c.status ?? "published",
    timezone: c.timezone ?? "UTC",
    minTeamSize: c.minTeamSize ?? 1,
    maxTeamSize: c.maxTeamSize ?? 4,
    scoringMethod: c.scoringMethod ?? "points",
    fairPlay: normalizeFairPlayConfig(c.fairPlay),
    event: normalizeEventDetails(c.event),
    participantCount: c.registeredUserIds.length,
  };
}

/**
 * What anyone may see of a contest: no entrant ids, no organiser id, no announcements
 * payload beyond what the page shows, and no organiser-only event notes.
 */
export function toPublicContest<T extends StoredContest>(contest: T) {
  const { registeredUserIds, organizerId: _organizerId, event, ...rest } = contest;
  return {
    ...rest,
    participantCount: registeredUserIds.length,
    event: toPublicEventDetails(normalizeEventDetails(event)),
  };
}
