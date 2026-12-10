import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import {
  classifyPlagiarismSeverity,
  compareCodeFingerprints,
  computeIcpcPenaltyMinutes,
  type SubmissionCodeFingerprint,
} from "./contest-integrity";
import { getServerEnv } from "./env";
import {
  readDb,
  writeDb,
  type ContestFairPlayConfig,
  type LocalDatabase,
  type StoredContest,
  type StoredContestDisqualification,
  type StoredContestPlagiarismFlag,
  type StoredSubmission,
} from "./store";
import { getSupabaseAdminClient } from "./supabase";

export const DEFAULT_FAIR_PLAY_CONFIG: ContestFairPlayConfig = {
  plagiarismCheckEnabled: true,
  similarityThreshold: 78,
  lockSolutionsDuringContest: true,
  blockCopyPaste: true,
  freezeMinutesBeforeEnd: 0,
};

export function normalizeFairPlayConfig(
  fairPlay?: Partial<ContestFairPlayConfig> | null
): ContestFairPlayConfig {
  const threshold = Number(fairPlay?.similarityThreshold ?? DEFAULT_FAIR_PLAY_CONFIG.similarityThreshold);
  return {
    plagiarismCheckEnabled:
      fairPlay?.plagiarismCheckEnabled ?? DEFAULT_FAIR_PLAY_CONFIG.plagiarismCheckEnabled,
    similarityThreshold: Number.isFinite(threshold)
      ? Math.min(99, Math.max(50, Math.round(threshold)))
      : DEFAULT_FAIR_PLAY_CONFIG.similarityThreshold,
    lockSolutionsDuringContest:
      fairPlay?.lockSolutionsDuringContest ?? DEFAULT_FAIR_PLAY_CONFIG.lockSolutionsDuringContest,
    blockCopyPaste:
      fairPlay?.blockCopyPaste ?? DEFAULT_FAIR_PLAY_CONFIG.blockCopyPaste,
    freezeMinutesBeforeEnd: Math.max(
      0,
      Math.min(720, Number(fairPlay?.freezeMinutesBeforeEnd ?? 0) || 0)
    ),
  };
}

export function isContestActiveWindow(contest: Pick<StoredContest, "status" | "startsAt" | "endsAt">, atIso: string): boolean {
  const status = contest.status ?? "published";
  if (status !== "published") return false;
  return atIso >= contest.startsAt && atIso <= contest.endsAt;
}

export function areTeammatesInContestLocal(
  db: LocalDatabase,
  contestSlug: string,
  userAId: string,
  userBId: string
): boolean {
  if (userAId === userBId) return true;
  return db.teams.some(
    (t) =>
      t.contestSlug === contestSlug &&
      t.memberIds.includes(userAId) &&
      t.memberIds.includes(userBId)
  );
}

/**
 * Recomputes a participant's score for one contest strictly from submissions inside
 * `[contest.startsAt, contest.endsAt]`. Disqualified participants retain a zeroed score.
 */
export function recalculateLocalUserContestScore(
  db: LocalDatabase,
  contest: StoredContest,
  userId: string
): void {
  const disqualification = db.contestDisqualifications.find(
    (dq) => dq.contestSlug === contest.slug && dq.userId === userId
  );

  const challengeSet = new Set(contest.challengeSlugs);
  const windowSubs = db.submissions
    .filter(
      (s) =>
        s.userId === userId &&
        challengeSet.has(s.challengeSlug) &&
        s.createdAt >= contest.startsAt &&
        s.createdAt <= contest.endsAt
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  let totalScore = 0;
  let solvedCount = 0;
  let penaltyMinutes = 0;
  let lastAcceptedAt = "";

  for (const chSlug of contest.challengeSlugs) {
    const chSubs = windowSubs.filter((s) => s.challengeSlug === chSlug);
    if (chSubs.length === 0) continue;

    let bestScore = 0;
    let firstPassIdx = -1;
    for (let i = 0; i < chSubs.length; i++) {
      const s = chSubs[i]!;
      if (s.score > bestScore) bestScore = s.score;
      if (s.passed && firstPassIdx === -1) firstPassIdx = i;
    }
    totalScore += bestScore;

    if (firstPassIdx >= 0) {
      solvedCount += 1;
      const firstPassAt = chSubs[firstPassIdx]!.createdAt;
      if (!lastAcceptedAt || firstPassAt > lastAcceptedAt) {
        lastAcceptedAt = firstPassAt;
      }
      penaltyMinutes += computeIcpcPenaltyMinutes(contest.startsAt, firstPassAt, firstPassIdx);
    }
  }

  totalScore = disqualification ? 0 : Math.round(totalScore * 100) / 100;
  const effectiveSolved = disqualification ? 0 : solvedCount;
  const effectivePenalty = disqualification ? 0 : penaltyMinutes;
  const fallbackTimestamp = windowSubs[windowSubs.length - 1]?.createdAt ?? new Date().toISOString();

  const existing = db.contestScores.find(
    (cs) => cs.contestSlug === contest.slug && cs.userId === userId
  );
  if (existing) {
    existing.totalScore = totalScore;
    existing.solvedCount = effectiveSolved;
    existing.penaltyMinutes = effectivePenalty;
    existing.isDisqualified = Boolean(disqualification);
    existing.disqualificationReason = disqualification?.reason;
    if (lastAcceptedAt) existing.lastAcceptedAt = lastAcceptedAt;
  } else {
    db.contestScores.push({
      contestSlug: contest.slug,
      userId,
      totalScore,
      solvedCount: effectiveSolved,
      penaltyMinutes: effectivePenalty,
      isDisqualified: Boolean(disqualification),
      disqualificationReason: disqualification?.reason,
      lastAcceptedAt: lastAcceptedAt || fallbackTimestamp,
    });
  }
}

function recordPlagiarismFlagIfNovel(
  db: LocalDatabase,
  candidate: Omit<StoredContestPlagiarismFlag, "id" | "status" | "createdAt">
): StoredContestPlagiarismFlag | null {
  const [u1, u2] =
    candidate.userAId < candidate.userBId
      ? [candidate.userAId, candidate.userBId]
      : [candidate.userBId, candidate.userAId];

  const existing = db.contestPlagiarismFlags.find(
    (f) =>
      f.contestSlug === candidate.contestSlug &&
      f.challengeSlug === candidate.challengeSlug &&
      ((f.userAId === candidate.userAId && f.userBId === candidate.userBId) ||
        (f.userAId === candidate.userBId && f.userBId === candidate.userAId))
  );

  if (existing) {
    if (candidate.similarityPercent > existing.similarityPercent) {
      existing.similarityPercent = candidate.similarityPercent;
      existing.exactNormalizedMatch = candidate.exactNormalizedMatch;
      existing.sharedHashes = candidate.sharedHashes;
      existing.severity = candidate.severity;
      existing.reason = candidate.reason;
      existing.submissionAId = candidate.submissionAId;
      existing.submissionBId = candidate.submissionBId;
    }
    return null;
  }

  const created: StoredContestPlagiarismFlag = {
    id: crypto.randomUUID(),
    ...candidate,
    // Keep original submission order in userA/userB when timestamps differ, fallback normalized pair ordering
    userAId: candidate.userAId,
    userBId: candidate.userBId,
    status: "pending_review",
    createdAt: new Date().toISOString(),
  };
  void u1;
  void u2;
  db.contestPlagiarismFlags.unshift(created);
  return created;
}

/**
 * Checks one newly evaluated contest submission against existing within-window submissions
 * from other non-teammate participants on the same challenge.
 */
export function scanContestSubmissionForPlagiarismLocal(
  db: LocalDatabase,
  contest: StoredContest,
  submission: StoredSubmission
): StoredContestPlagiarismFlag[] {
  const fp = submission.fingerprint;
  if (!fp || submission.score <= 0) return [];
  const fairPlay = normalizeFairPlayConfig(contest.fairPlay);
  if (!fairPlay.plagiarismCheckEnabled) return [];

  const peers = db.submissions.filter(
    (s) =>
      s.id !== submission.id &&
      s.userId !== submission.userId &&
      s.challengeSlug === submission.challengeSlug &&
      s.score > 0 &&
      s.fingerprint &&
      s.createdAt >= contest.startsAt &&
      s.createdAt <= contest.endsAt &&
      contest.registeredUserIds.includes(s.userId) &&
      !areTeammatesInContestLocal(db, contest.slug, s.userId, submission.userId)
  );

  // Compare against each competing user's latest/highest-scoring submission for that challenge
  const bestByPeer = new Map<string, StoredSubmission>();
  for (const peerSub of peers) {
    const prev = bestByPeer.get(peerSub.userId);
    if (!prev || peerSub.score > prev.score) {
      bestByPeer.set(peerSub.userId, peerSub);
    }
  }

  const flagged: StoredContestPlagiarismFlag[] = [];
  for (const peerSub of bestByPeer.values()) {
    const cmp = compareCodeFingerprints(fp, peerSub.fingerprint!);
    const severity = classifyPlagiarismSeverity(cmp.similarityPercent, fairPlay.similarityThreshold);
    if (!severity) continue;

    // Put the earlier submitter as userA and the later submitter as userB for fair audit attribution
    const isPeerEarlier = peerSub.createdAt <= submission.createdAt;
    const earlier = isPeerEarlier ? peerSub : submission;
    const later = isPeerEarlier ? submission : peerSub;

    const reason = cmp.exactNormalizedMatch
      ? `100% normalized structural match (${fp.tokenCount} canonical tokens) across separate entrants.`
      : `${cmp.similarityPercent}% Winnowing k-gram structural similarity (${cmp.sharedHashes} shared code fingerprints).`;

    const created = recordPlagiarismFlagIfNovel(db, {
      contestSlug: contest.slug,
      challengeSlug: submission.challengeSlug,
      userAId: earlier.userId,
      userBId: later.userId,
      submissionAId: earlier.id,
      submissionBId: later.id,
      similarityPercent: cmp.similarityPercent,
      exactNormalizedMatch: cmp.exactNormalizedMatch,
      sharedHashes: cmp.sharedHashes,
      severity,
      reason,
    });
    if (created) flagged.push(created);
  }
  return flagged;
}

export interface HydratedPlagiarismFlag extends StoredContestPlagiarismFlag {
  userAUsername: string;
  userBUsername: string;
}

export interface ContestClipboardAlert {
  username: string;
  challengeSlug: string;
  blockedClipboardAttempts: number;
  blockedBulkInsertAttempts: number;
  submittedAt: string;
}

export interface ContestIntegrityReport {
  contestSlug: string;
  contestTitle: string;
  fairPlay: ContestFairPlayConfig;
  flaggedCount: number;
  pendingCount: number;
  confirmedCount: number;
  disqualifiedCount: number;
  clipboardAlertCount: number;
  clipboardAlerts: ContestClipboardAlert[];
  flags: HydratedPlagiarismFlag[];
  disqualifications: Array<StoredContestDisqualification & { username: string }>;
}

export async function getContestIntegrityReport(
  contestSlug: string,
  actorId: string,
  isPlatformAdmin: boolean
): Promise<ContestIntegrityReport> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: c } = await supabase
      .from("contests")
      .select("id, slug, title, organizer_id, fair_play")
      .eq("slug", contestSlug)
      .maybeSingle();
    if (!c) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
    if (String(c.organizer_id) !== actorId && !isPlatformAdmin) {
      throw new ConsinzoError(
        "FORBIDDEN",
        "Only the competition organizer or platform admin can view integrity reports.",
        403
      );
    }

    const fairPlay = normalizeFairPlayConfig(
      (c.fair_play as Partial<ContestFairPlayConfig> | null) ?? null
    );
    const { data: flagRows, error: flagErr } = await supabase
      .from("contest_plagiarism_flags")
      .select("*")
      .eq("contest_id", c.id)
      .order("similarity_percent", { ascending: false });

    const { data: dqRows } = await supabase
      .from("contest_scores")
      .select("user_id, disqualification_reason, last_accepted_at, profiles(username)")
      .eq("contest_id", c.id)
      .eq("is_disqualified", true);

    const userIds = Array.from(
      new Set(
        (flagRows ?? []).flatMap((f: Record<string, unknown>) => [
          String(f.user_a_id),
          String(f.user_b_id),
        ])
      )
    );
    const usernameMap = new Map<string, string>();
    if (userIds.length > 0 && !flagErr) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);
      for (const p of profs ?? []) {
        usernameMap.set(String(p.id), String(p.username));
      }
    }

    const flags: HydratedPlagiarismFlag[] = (flagErr ? [] : (flagRows ?? [])).map(
      (f: Record<string, unknown>) => ({
        id: String(f.id),
        contestSlug,
        challengeSlug: String(f.challenge_slug),
        userAId: String(f.user_a_id),
        userBId: String(f.user_b_id),
        userAUsername: usernameMap.get(String(f.user_a_id)) ?? "developer",
        userBUsername: usernameMap.get(String(f.user_b_id)) ?? "developer",
        submissionAId: String(f.submission_a_id ?? ""),
        submissionBId: String(f.submission_b_id ?? ""),
        similarityPercent: Number(f.similarity_percent ?? 0),
        exactNormalizedMatch: Boolean(f.exact_normalized_match),
        sharedHashes: Number(f.shared_hashes ?? 0),
        severity: (String(f.severity) === "critical" ? "critical" : "high") as "high" | "critical",
        status: String(f.status) as StoredContestPlagiarismFlag["status"],
        reason: String(f.reason ?? ""),
        reviewedBy: f.reviewed_by ? String(f.reviewed_by) : undefined,
        reviewedAt: f.reviewed_at ? String(f.reviewed_at) : undefined,
        createdAt: String(f.created_at),
      })
    );

    const disqualifications = (dqRows ?? []).map((row: Record<string, unknown>) => {
      const prof = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as
        | { username?: string }
        | undefined;
      return {
        contestSlug,
        userId: String(row.user_id),
        username: prof?.username ?? "developer",
        reason: String(row.disqualification_reason ?? "Plagiarism confirmed"),
        disqualifiedBy: actorId,
        disqualifiedAt: String(row.last_accepted_at ?? new Date().toISOString()),
      };
    });

    return {
      contestSlug,
      contestTitle: String(c.title),
      fairPlay,
      flaggedCount: flags.length,
      pendingCount: flags.filter((f) => f.status === "pending_review").length,
      confirmedCount: flags.filter((f) => f.status === "confirmed_plagiarism").length,
      disqualifiedCount: disqualifications.length,
      clipboardAlertCount: 0,
      clipboardAlerts: [],
      flags,
      disqualifications,
    };
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  if (contest.organizerId !== actorId && !isPlatformAdmin) {
    throw new ConsinzoError(
      "FORBIDDEN",
      "Only the competition organizer or platform admin can view integrity reports.",
      403
    );
  }

  const flags: HydratedPlagiarismFlag[] = db.contestPlagiarismFlags
    .filter((f) => f.contestSlug === contestSlug)
    .sort((a, b) => b.similarityPercent - a.similarityPercent)
    .map((f) => ({
      ...f,
      userAUsername: db.users.find((u) => u.id === f.userAId)?.username ?? "developer",
      userBUsername: db.users.find((u) => u.id === f.userBId)?.username ?? "developer",
    }));

  const disqualifications = db.contestDisqualifications
    .filter((dq) => dq.contestSlug === contestSlug)
    .map((dq) => ({
      ...dq,
      username: db.users.find((u) => u.id === dq.userId)?.username ?? "developer",
    }));

  const challengeSet = new Set(contest.challengeSlugs);
  const clipboardAlerts: ContestClipboardAlert[] = db.submissions
    .filter(
      (s) =>
        challengeSet.has(s.challengeSlug) &&
        contest.registeredUserIds.includes(s.userId) &&
        s.createdAt >= contest.startsAt &&
        s.createdAt <= contest.endsAt &&
        ((s.integrityTelemetry?.blockedBulkInsertAttempts ?? 0) > 0 ||
          (s.integrityTelemetry?.blockedClipboardAttempts ?? 0) >= 3)
    )
    .map((s) => ({
      username: db.users.find((u) => u.id === s.userId)?.username ?? "developer",
      challengeSlug: s.challengeSlug,
      blockedClipboardAttempts: s.integrityTelemetry?.blockedClipboardAttempts ?? 0,
      blockedBulkInsertAttempts: s.integrityTelemetry?.blockedBulkInsertAttempts ?? 0,
      submittedAt: s.createdAt,
    }));

  return {
    contestSlug,
    contestTitle: contest.title,
    fairPlay: normalizeFairPlayConfig(contest.fairPlay),
    flaggedCount: flags.length,
    pendingCount: flags.filter((f) => f.status === "pending_review").length,
    confirmedCount: flags.filter((f) => f.status === "confirmed_plagiarism").length,
    disqualifiedCount: disqualifications.length,
    clipboardAlertCount: clipboardAlerts.length,
    clipboardAlerts,
    flags,
    disqualifications,
  };
}

export async function runContestIntegrityScan(
  contestSlug: string,
  actorId: string,
  isPlatformAdmin: boolean
): Promise<ContestIntegrityReport> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    // Verify access cleanly; Supabase live scan compares stored submission fingerprints for the contest
    const report = await getContestIntegrityReport(contestSlug, actorId, isPlatformAdmin);
    const { data: contest } = await supabase
      .from("contests")
      .select("id, starts_at, ends_at, fair_play, contest_challenges(challenge_id, challenges(slug)), contest_entries(user_id, team_id)")
      .eq("slug", contestSlug)
      .maybeSingle();

    if (contest?.id) {
      const challengeRows = (contest.contest_challenges as Array<Record<string, unknown>> | undefined) ?? [];
      const chMap = new Map<string, string>();
      for (const cc of challengeRows) {
        const ch = (Array.isArray(cc.challenges) ? cc.challenges[0] : cc.challenges) as
          | { slug?: string }
          | undefined;
        if (cc.challenge_id && ch?.slug) chMap.set(String(cc.challenge_id), ch.slug);
      }
      const entryRows = (contest.contest_entries as Array<{ user_id: string; team_id: string | null }> | undefined) ?? [];
      const teamByUser = new Map<string, string>();
      const registeredIds: string[] = [];
      for (const e of entryRows) {
        registeredIds.push(e.user_id);
        if (e.team_id) teamByUser.set(e.user_id, e.team_id);
      }
      const chIds = Array.from(chMap.keys());
      if (chIds.length > 0 && registeredIds.length > 1) {
        const { data: subs } = await supabase
          .from("submissions")
          .select("id, user_id, challenge_id, score, fingerprint, created_at")
          .in("user_id", registeredIds)
          .in("challenge_id", chIds)
          .gt("score", 0)
          .gte("created_at", contest.starts_at)
          .lte("created_at", contest.ends_at);

        const fpSubs = (subs ?? []).filter(
          (s: Record<string, unknown>) => s.fingerprint && typeof s.fingerprint === "object"
        );
        const byChallenge = new Map<string, Array<Record<string, unknown>>>();
        for (const s of fpSubs) {
          const cid = String(s.challenge_id);
          const list = byChallenge.get(cid) ?? [];
          list.push(s);
          byChallenge.set(cid, list);
        }
        const fairPlay = normalizeFairPlayConfig(
          (contest.fair_play as Partial<ContestFairPlayConfig> | null) ?? null
        );
        for (const [cid, list] of byChallenge.entries()) {
          const chSlug = chMap.get(cid) ?? cid;
          for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
              const a = list[i]!;
              const b = list[j]!;
              const uidA = String(a.user_id);
              const uidB = String(b.user_id);
              if (uidA === uidB) continue;
              const teamA = teamByUser.get(uidA);
              const teamB = teamByUser.get(uidB);
              if (teamA && teamB && teamA === teamB) continue;

              const cmp = compareCodeFingerprints(
                a.fingerprint as SubmissionCodeFingerprint,
                b.fingerprint as SubmissionCodeFingerprint
              );
              const sev = classifyPlagiarismSeverity(cmp.similarityPercent, fairPlay.similarityThreshold);
              if (!sev) continue;
              const isAEarlier = String(a.created_at) <= String(b.created_at);
              const earlier = isAEarlier ? a : b;
              const later = isAEarlier ? b : a;
              try {
                await supabase.from("contest_plagiarism_flags").insert({
                  contest_id: contest.id,
                  challenge_slug: chSlug,
                  user_a_id: String(earlier.user_id),
                  user_b_id: String(later.user_id),
                  submission_a_id: String(earlier.id),
                  submission_b_id: String(later.id),
                  similarity_percent: cmp.similarityPercent,
                  exact_normalized_match: cmp.exactNormalizedMatch,
                  shared_hashes: cmp.sharedHashes,
                  severity: sev,
                  status: "pending_review",
                  reason: `${cmp.similarityPercent}% structural fingerprint similarity (${cmp.sharedHashes} shared hashes).`,
                });
              } catch {
                // Non-fatal if migration 0016 hasn't been applied yet
              }
            }
          }
        }
      }
      return getContestIntegrityReport(contestSlug, actorId, isPlatformAdmin);
    }
    return report;
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  if (contest.organizerId !== actorId && !isPlatformAdmin) {
    throw new ConsinzoError(
      "FORBIDDEN",
      "Only the competition organizer or platform admin can scan contest integrity.",
      403
    );
  }

  const challengeSet = new Set(contest.challengeSlugs);
  const subs = db.submissions
    .filter(
      (s) =>
        challengeSet.has(s.challengeSlug) &&
        s.score > 0 &&
        s.fingerprint &&
        s.createdAt >= contest.startsAt &&
        s.createdAt <= contest.endsAt &&
        contest.registeredUserIds.includes(s.userId)
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const sub of subs) {
    scanContestSubmissionForPlagiarismLocal(db, contest, sub);
  }
  writeDb(db);
  return getContestIntegrityReport(contestSlug, actorId, isPlatformAdmin);
}

export async function reviewContestPlagiarismFlag(params: {
  contestSlug: string;
  flagId: string;
  actorId: string;
  isPlatformAdmin: boolean;
  decision: "confirmed_plagiarism" | "dismissed_false_positive";
  disqualifyTarget?: "later_submitter" | "both" | "none";
  note?: string;
}): Promise<ContestIntegrityReport> {
  const { contestSlug, flagId, actorId, isPlatformAdmin, decision } = params;
  const disqualifyTarget = params.disqualifyTarget ?? "later_submitter";

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: contest } = await supabase
      .from("contests")
      .select("id, organizer_id")
      .eq("slug", contestSlug)
      .maybeSingle();
    if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
    if (String(contest.organizer_id) !== actorId && !isPlatformAdmin) {
      throw new ConsinzoError("FORBIDDEN", "Not authorized to moderate this contest.", 403);
    }

    const { data: flag } = await supabase
      .from("contest_plagiarism_flags")
      .select("*")
      .eq("id", flagId)
      .eq("contest_id", contest.id)
      .maybeSingle();
    if (!flag) throw new ConsinzoError("NOT_FOUND", "Plagiarism flag not found.", 404);

    const now = new Date().toISOString();
    await supabase
      .from("contest_plagiarism_flags")
      .update({
        status: decision,
        reviewed_by: actorId,
        reviewed_at: now,
      })
      .eq("id", flagId);

    const targetUsers =
      decision === "confirmed_plagiarism"
        ? disqualifyTarget === "both"
          ? [String(flag.user_a_id), String(flag.user_b_id)]
          : disqualifyTarget === "later_submitter"
            ? [String(flag.user_b_id)]
            : []
        : [];

    for (const uid of targetUsers) {
      await supabase.from("contest_scores").upsert(
        {
          contest_id: contest.id,
          user_id: uid,
          total_score: 0,
          solved_count: 0,
          penalty_minutes: 0,
          is_disqualified: true,
          disqualification_reason:
            params.note ?? `Disqualified for verified plagiarism on ${String(flag.challenge_slug)}.`,
          last_accepted_at: now,
        },
        { onConflict: "contest_id,user_id" }
      );
    }
    return getContestIntegrityReport(contestSlug, actorId, isPlatformAdmin);
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  if (contest.organizerId !== actorId && !isPlatformAdmin) {
    throw new ConsinzoError("FORBIDDEN", "Not authorized to moderate this contest.", 403);
  }

  const flag = db.contestPlagiarismFlags.find(
    (f) => f.id === flagId && f.contestSlug === contestSlug
  );
  if (!flag) throw new ConsinzoError("NOT_FOUND", "Plagiarism flag not found.", 404);

  const now = new Date().toISOString();
  flag.status = decision;
  flag.reviewedBy = actorId;
  flag.reviewedAt = now;

  if (decision === "confirmed_plagiarism" && disqualifyTarget !== "none") {
    const targets = disqualifyTarget === "both" ? [flag.userAId, flag.userBId] : [flag.userBId];
    for (const uid of targets) {
      if (!db.contestDisqualifications.some((d) => d.contestSlug === contestSlug && d.userId === uid)) {
        db.contestDisqualifications.push({
          contestSlug,
          userId: uid,
          reason:
            params.note?.trim() ||
            `Confirmed plagiarism (${flag.similarityPercent}% match) on ${flag.challengeSlug}.`,
          flagId: flag.id,
          disqualifiedBy: actorId,
          disqualifiedAt: now,
        });
      }
      recalculateLocalUserContestScore(db, contest, uid);
    }
  } else if (decision === "dismissed_false_positive") {
    // Reinstate scores if disqualification was strictly from this dismissed flag
    const toRemove = db.contestDisqualifications.filter(
      (d) => d.contestSlug === contestSlug && d.flagId === flag.id
    );
    if (toRemove.length > 0) {
      db.contestDisqualifications = db.contestDisqualifications.filter(
        (d) => !(d.contestSlug === contestSlug && d.flagId === flag.id)
      );
      for (const removed of toRemove) {
        recalculateLocalUserContestScore(db, contest, removed.userId);
      }
    }
  }

  writeDb(db);
  return getContestIntegrityReport(contestSlug, actorId, isPlatformAdmin);
}
