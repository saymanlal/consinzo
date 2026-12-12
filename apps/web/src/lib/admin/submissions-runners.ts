import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "@/lib/env";
import { ACCOUNT_RUNS_PER_HOUR, GUEST_LIMITS } from "@/lib/guest-limits";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export interface RunnerRateLimitsConfig {
  guestRunsPerHour: number;
  accountRunsPerHour: number;
  submissionRunsPerHour: number;
}

export const DEFAULT_RATE_LIMITS: RunnerRateLimitsConfig = {
  guestRunsPerHour: GUEST_LIMITS.RUNS_PER_HOUR,
  accountRunsPerHour: ACCOUNT_RUNS_PER_HOUR,
  submissionRunsPerHour: 60,
};

async function getSystemSetting<T>(key: string, fallback: T): Promise<T> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (data?.value !== undefined && data?.value !== null) {
      return data.value as T;
    }
    return fallback;
  }
  const db = readDb();
  const val = db.systemSettings[key];
  return val !== undefined ? (val as T) : fallback;
}

async function setSystemSetting(key: string, value: unknown, actorId: string): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("system_settings").upsert({
      key,
      value,
      updated_by: actorId,
      updated_at: now,
    });
    return;
  }
  const db = readDb();
  db.systemSettings[key] = value;
  writeDb(db);
}

export async function getRunnerControls(): Promise<{
  killSwitches: Record<string, boolean>;
  rateLimits: RunnerRateLimitsConfig;
}> {
  const [killSwitches, rateLimits] = await Promise.all([
    getSystemSetting<Record<string, boolean>>("runner.kill_switches", {}),
    getSystemSetting<RunnerRateLimitsConfig>("rate_limits", DEFAULT_RATE_LIMITS),
  ]);
  return {
    killSwitches: killSwitches ?? {},
    rateLimits: { ...DEFAULT_RATE_LIMITS, ...(rateLimits ?? {}) },
  };
}

export async function isChainKilled(ecosystem: string): Promise<boolean> {
  const { killSwitches } = await getRunnerControls();
  return Boolean(killSwitches[ecosystem]);
}

export async function updateRunnerControls(input: {
  actorId: string;
  killSwitches?: Record<string, boolean>;
  rateLimits?: Partial<RunnerRateLimitsConfig>;
  ipAddress: string;
  userAgent: string;
}) {
  const before = await getRunnerControls();
  const nextKillSwitches = input.killSwitches ?? before.killSwitches;
  const nextRateLimits: RunnerRateLimitsConfig = {
    ...before.rateLimits,
    ...(input.rateLimits ?? {}),
  };

  await Promise.all([
    setSystemSetting("runner.kill_switches", nextKillSwitches, input.actorId),
    setSystemSetting("rate_limits", nextRateLimits, input.actorId),
  ]);

  await recordAdminAudit({
    actorId: input.actorId,
    action: "runner.controls_updated",
    targetType: "system_settings",
    targetId: "runner_controls",
    beforeState: before as unknown as Record<string, unknown>,
    afterState: { killSwitches: nextKillSwitches, rateLimits: nextRateLimits },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { killSwitches: nextKillSwitches, rateLimits: nextRateLimits };
}

export async function listAdminSubmissions(query: {
  q?: string;
  challengeSlug?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
  const q = query.q?.trim().toLowerCase() ?? "";

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    let req = supabase
      .from("submissions")
      .select(
        "id, user_id, status, score, max_points, passed, compiled, duration_ms, average_gas_used, runner_name, compiler_version, created_at, profiles(username), challenges(slug)",
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (query.status) req = req.eq("status", query.status);
    const from = (page - 1) * pageSize;
    const { data, count } = await req.range(from, from + pageSize - 1);

    const items = (data ?? [])
      .map((r) => {
        const pRel = r.profiles as { username?: string } | Array<{ username?: string }> | null;
        const cRel = r.challenges as { slug?: string } | Array<{ slug?: string }> | null;
        const username = (Array.isArray(pRel) ? pRel[0]?.username : pRel?.username) ?? "";
        const challengeSlug = (Array.isArray(cRel) ? cRel[0]?.slug : cRel?.slug) ?? "";
        return {
          id: String(r.id),
          userId: String(r.user_id),
          username,
          challengeSlug,
          status: String(r.status),
          score: Number(r.score ?? 0),
          maxPoints: Number(r.max_points ?? 100),
          passed: Boolean(r.passed),
          compiled: Boolean(r.compiled),
          durationMs: Number(r.duration_ms ?? 0),
          averageGasUsed: r.average_gas_used ? Number(r.average_gas_used) : null,
          runnerName: String(r.runner_name ?? ""),
          compilerVersion: String(r.compiler_version ?? ""),
          sanitizedLogs: [] as string[],
          submittedFiles: [] as Array<{ path: string; content: string }>,
          createdAt: String(r.created_at),
        };
      })
      .filter((item) => {
        if (query.challengeSlug && item.challengeSlug !== query.challengeSlug) return false;
        if (q) {
          return (
            item.username.toLowerCase().includes(q) ||
            item.challengeSlug.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q)
          );
        }
        return true;
      });

    return { items, total: count ?? items.length, page, pageSize };
  }

  const db = readDb();
  const userById = new Map(db.users.map((u) => [u.id, u.username]));
  const filtered = db.submissions
    .filter((s) => {
      if (query.challengeSlug && s.challengeSlug !== query.challengeSlug) return false;
      if (query.status && s.status !== query.status) return false;
      if (q) {
        const uname = (userById.get(s.userId) ?? "").toLowerCase();
        if (
          !uname.includes(q) &&
          !s.challengeSlug.toLowerCase().includes(q) &&
          !s.id.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize).map((s) => ({
    id: s.id,
    userId: s.userId,
    username: userById.get(s.userId) ?? "unknown",
    challengeSlug: s.challengeSlug,
    status: s.status,
    score: s.score,
    maxPoints: s.maxPoints,
    passed: s.passed,
    compiled: s.compiled,
    durationMs: s.durationMs,
    averageGasUsed: s.averageGasUsed ?? null,
    runnerName: s.runnerName,
    compilerVersion: s.compilerVersion,
    sanitizedLogs: s.sanitizedLogs,
    submittedFiles: s.submittedFiles ?? [],
    createdAt: s.createdAt,
  }));

  return { items, total: filtered.length, page, pageSize };
}

export async function regradeSubmissionByAdmin(input: {
  actorId: string;
  submissionId: string;
  ipAddress: string;
  userAgent: string;
}) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: sub } = await supabase
      .from("submissions")
      .select("id, status, score")
      .eq("id", input.submissionId)
      .maybeSingle();
    if (!sub) throw new ConsinzoError("NOT_FOUND", "Submission not found.", 404);
    await supabase
      .from("submissions")
      .update({ status: "queued" })
      .eq("id", input.submissionId);
    await recordAdminAudit({
      actorId: input.actorId,
      action: "submission.regrade_queued",
      targetType: "submission",
      targetId: input.submissionId,
      beforeState: { status: sub.status, score: sub.score },
      afterState: { status: "queued" },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, id: input.submissionId, status: "queued" };
  }

  const db = readDb();
  const sub = db.submissions.find((s) => s.id === input.submissionId);
  if (!sub) throw new ConsinzoError("NOT_FOUND", "Submission not found.", 404);
  const before = { status: sub.status, score: sub.score };
  sub.status = "queued";
  writeDb(db);
  await recordAdminAudit({
    actorId: input.actorId,
    action: "submission.regrade_queued",
    targetType: "submission",
    targetId: input.submissionId,
    beforeState: before,
    afterState: { status: "queued" },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true, id: input.submissionId, status: "queued" };
}

export async function getRunnerHealthMetrics() {
  const controls = await getRunnerControls();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (supabase) {
    const { data: events } = await supabase
      .from("runner_health_events")
      .select("ecosystem, status, duration_ms, queue_depth, user_id, is_guest")
      .order("created_at", { ascending: false })
      .limit(1000);
    const list = events ?? [];
    const perChain = new Map<
      string,
      { runs: number; failures: number; timeouts: number; totalMs: number; maxQueue: number }
    >();
    const perUser = new Map<string, number>();

    for (const e of list) {
      const chain = String(e.ecosystem);
      const entry = perChain.get(chain) ?? {
        runs: 0,
        failures: 0,
        timeouts: 0,
        totalMs: 0,
        maxQueue: 0,
      };
      entry.runs += 1;
      if (e.status === "runner_error" || e.status === "compile_error" || e.status === "test_failure") {
        entry.failures += 1;
      }
      if (e.status === "timeout") entry.timeouts += 1;
      entry.totalMs += Number(e.duration_ms ?? 0);
      entry.maxQueue = Math.max(entry.maxQueue, Number(e.queue_depth ?? 0));
      perChain.set(chain, entry);

      const uKey = e.user_id ? String(e.user_id) : "guest";
      perUser.set(uKey, (perUser.get(uKey) ?? 0) + 1);
    }

    return {
      controls,
      totalEvents: list.length,
      perChain: [...perChain.entries()].map(([ecosystem, v]) => ({
        ecosystem,
        runs: v.runs,
        failures: v.failures,
        timeouts: v.timeouts,
        avgLatencyMs: v.runs > 0 ? Math.round(v.totalMs / v.runs) : 0,
        queueDepth: v.maxQueue,
      })),
      topUsers: [...perUser.entries()]
        .map(([userId, runs]) => ({ userId, runs }))
        .sort((a, b) => b.runs - a.runs)
        .slice(0, 10),
    };
  }

  const db = readDb();
  const list = db.runnerHealthEvents;
  const perChain = new Map<
    string,
    { runs: number; failures: number; timeouts: number; totalMs: number; maxQueue: number }
  >();
  const perUser = new Map<string, number>();

  for (const e of list) {
    const entry = perChain.get(e.ecosystem) ?? {
      runs: 0,
      failures: 0,
      timeouts: 0,
      totalMs: 0,
      maxQueue: 0,
    };
    entry.runs += 1;
    if (e.status !== "ok") entry.failures += 1;
    if (e.status === "timeout") entry.timeouts += 1;
    entry.totalMs += e.durationMs;
    entry.maxQueue = Math.max(entry.maxQueue, e.queueDepth);
    perChain.set(e.ecosystem, entry);

    const uKey = e.userId ?? "guest";
    perUser.set(uKey, (perUser.get(uKey) ?? 0) + 1);
  }

  return {
    controls,
    totalEvents: list.length,
    perChain: [...perChain.entries()].map(([ecosystem, v]) => ({
      ecosystem,
      runs: v.runs,
      failures: v.failures,
      timeouts: v.timeouts,
      avgLatencyMs: v.runs > 0 ? Math.round(v.totalMs / v.runs) : 0,
      queueDepth: v.maxQueue,
    })),
    topUsers: [...perUser.entries()]
      .map(([userId, runs]) => ({ userId, runs }))
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 10),
  };
}
