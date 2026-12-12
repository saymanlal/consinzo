import { getServerEnv } from "@/lib/env";
import { readDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";

export interface OverviewQuery {
  from?: string;
  to?: string;
  compare?: boolean;
}

export interface OverviewAnalytics {
  period: { from: string; to: string; prevFrom?: string; prevTo?: string };
  kpis: {
    totalUsers: number;
    newSignups: number;
    prevNewSignups: number | null;
    dau: number | null;
    wau: number | null;
    mau: number | null;
    guestRuns: number | null;
    submissions: number;
    prevSubmissions: number | null;
    passRate: number | null;
    certificatesIssued: number | null;
    activeCompetitions: number;
  };
  funnel: Array<{ step: string; label: string; count: number | null }>;
  cohorts: Array<{
    cohortWeek: string;
    size: number;
    d1Pct: number | null;
    d7Pct: number | null;
    d30Pct: number | null;
  }>;
  trafficSources: Array<{ source: string; visits: number; signups: number }>;
}

function inRange(iso: string, fromIso: string, toIso: string): boolean {
  return iso >= fromIso && iso <= toIso;
}

export async function getAdminOverviewAnalytics(
  query: OverviewQuery = {}
): Promise<OverviewAnalytics> {
  const now = new Date();
  const toDate = query.to ? new Date(query.to) : now;
  const fromDate = query.from
    ? new Date(query.from)
    : new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);

  const fromIso = fromDate.toISOString();
  const toIso = toDate.toISOString();
  const spanMs = Math.max(24 * 60 * 60 * 1000, toDate.getTime() - fromDate.getTime());
  const prevFromIso = new Date(fromDate.getTime() - spanMs).toISOString();
  const prevToIso = fromIso;

  const dayAgoIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const weekAgoIso = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const monthAgoIso = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const [
      { count: totalUsers },
      { count: newSignups },
      { count: prevNewSignups },
      { data: subs },
      { count: prevSubs },
      { count: certCount },
      { data: contests },
      { data: events },
      { data: profiles },
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", fromIso)
        .lte("created_at", toIso),
      query.compare
        ? supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .gte("created_at", prevFromIso)
            .lt("created_at", prevToIso)
        : Promise.resolve({ count: null }),
      supabase
        .from("submissions")
        .select("user_id, passed, created_at")
        .gte("created_at", fromIso)
        .lte("created_at", toIso),
      query.compare
        ? supabase
            .from("submissions")
            .select("id", { count: "exact", head: true })
            .gte("created_at", prevFromIso)
            .lt("created_at", prevToIso)
        : Promise.resolve({ count: null }),
      supabase.from("user_achievements").select("user_id", { count: "exact", head: true }),
      supabase.from("contests").select("starts_at, ends_at, status"),
      supabase
        .from("analytics_events")
        .select("event_name, user_id, utm_source, referrer, created_at")
        .gte("created_at", fromIso)
        .lte("created_at", toIso),
      supabase
        .from("profiles")
        .select("id, last_seen_at, utm_source, referrer, created_at")
        .order("created_at", { ascending: false })
        .limit(2000),
    ]);

    const subList = subs ?? [];
    const passedSubs = subList.filter((s) => Boolean(s.passed)).length;
    const passRate = subList.length > 0 ? Math.round((passedSubs / subList.length) * 100) : null;
    const nowIso = now.toISOString();
    const activeCompetitions = (contests ?? []).filter(
      (c) =>
        c.status !== "cancelled" &&
        c.status !== "archived" &&
        String(c.starts_at) <= nowIso &&
        String(c.ends_at) >= nowIso
    ).length;

    const profs = profiles ?? [];
    const seenUsers = profs.filter((p) => Boolean(p.last_seen_at));
    const dau = seenUsers.length
      ? seenUsers.filter((p) => String(p.last_seen_at) >= dayAgoIso).length
      : null;
    const wau = seenUsers.length
      ? seenUsers.filter((p) => String(p.last_seen_at) >= weekAgoIso).length
      : null;
    const mau = seenUsers.length
      ? seenUsers.filter((p) => String(p.last_seen_at) >= monthAgoIso).length
      : null;

    const evList = events ?? [];
    const visits = evList.filter((e) => e.event_name === "visit").length;
    const guestRuns = evList.filter((e) => e.event_name === "guest_run").length;
    const firstSubUsers = new Set(subList.map((s) => String(s.user_id))).size;
    const firstPassUsers = new Set(
      subList.filter((s) => Boolean(s.passed)).map((s) => String(s.user_id))
    ).size;

    const sourceMap = new Map<string, { visits: number; signups: number }>();
    for (const e of evList) {
      const src = String(e.utm_source || e.referrer || "direct");
      const entry = sourceMap.get(src) ?? { visits: 0, signups: 0 };
      if (e.event_name === "visit") entry.visits += 1;
      sourceMap.set(src, entry);
    }
    for (const p of profs) {
      if (!inRange(String(p.created_at), fromIso, toIso)) continue;
      if (p.utm_source || p.referrer) {
        const src = String(p.utm_source || p.referrer);
        const entry = sourceMap.get(src) ?? { visits: 0, signups: 0 };
        entry.signups += 1;
        sourceMap.set(src, entry);
      }
    }

    return {
      period: {
        from: fromIso,
        to: toIso,
        prevFrom: query.compare ? prevFromIso : undefined,
        prevTo: query.compare ? prevToIso : undefined,
      },
      kpis: {
        totalUsers: totalUsers ?? 0,
        newSignups: newSignups ?? 0,
        prevNewSignups: query.compare ? (prevNewSignups ?? 0) : null,
        dau,
        wau,
        mau,
        guestRuns: guestRuns > 0 ? guestRuns : null,
        submissions: subList.length,
        prevSubmissions: query.compare ? (prevSubs ?? 0) : null,
        passRate,
        certificatesIssued: (certCount ?? 0) > 0 ? certCount ?? 0 : null,
        activeCompetitions,
      },
      funnel: [
        { step: "visit", label: "Visits", count: visits > 0 ? visits : null },
        { step: "guest_run", label: "Guest Runs", count: guestRuns > 0 ? guestRuns : null },
        { step: "signup", label: "Signups", count: newSignups ?? 0 },
        { step: "first_submission", label: "First Submission", count: firstSubUsers },
        { step: "first_pass", label: "First Pass", count: firstPassUsers },
        {
          step: "return_7d",
          label: "Return in 7d",
          count: wau,
        },
      ],
      cohorts: [],
      trafficSources: [...sourceMap.entries()]
        .map(([source, v]) => ({ source, ...v }))
        .sort((a, b) => b.visits + b.signups - (a.visits + a.signups))
        .slice(0, 12),
    };
  }

  // Local store mode
  const db = readDb();
  const activeUsers = db.users.filter((u) => u.status !== "deleted");
  const newSignups = activeUsers.filter((u) => inRange(u.createdAt, fromIso, toIso)).length;
  const prevNewSignups = query.compare
    ? activeUsers.filter((u) => u.createdAt >= prevFromIso && u.createdAt < prevToIso).length
    : null;

  const subs = db.submissions.filter((s) => inRange(s.createdAt, fromIso, toIso));
  const prevSubmissions = query.compare
    ? db.submissions.filter((s) => s.createdAt >= prevFromIso && s.createdAt < prevToIso).length
    : null;
  const passedSubs = subs.filter((s) => s.passed).length;
  const passRate = subs.length > 0 ? Math.round((passedSubs / subs.length) * 100) : null;

  const nowIso = now.toISOString();
  const activeCompetitions = db.contests.filter(
    (c) =>
      c.status !== "cancelled" &&
      c.status !== "archived" &&
      c.startsAt <= nowIso &&
      c.endsAt >= nowIso
  ).length;

  const seenUsers = activeUsers.filter((u) => Boolean(u.lastSeenAt));
  const dau = seenUsers.length
    ? seenUsers.filter((u) => (u.lastSeenAt ?? "") >= dayAgoIso).length
    : null;
  const wau = seenUsers.length
    ? seenUsers.filter((u) => (u.lastSeenAt ?? "") >= weekAgoIso).length
    : null;
  const mau = seenUsers.length
    ? seenUsers.filter((u) => (u.lastSeenAt ?? "") >= monthAgoIso).length
    : null;

  const events = db.analyticsEvents.filter((e) => inRange(e.createdAt, fromIso, toIso));
  const visits = events.filter((e) => e.eventName === "visit").length;
  const guestRuns = events.filter((e) => e.eventName === "guest_run").length;
  const firstSubUsers = new Set(subs.map((s) => s.userId)).size;
  const firstPassUsers = new Set(subs.filter((s) => s.passed).map((s) => s.userId)).size;

  const sourceMap = new Map<string, { visits: number; signups: number }>();
  for (const e of events) {
    const src = e.utmSource || e.referrer || "direct";
    const entry = sourceMap.get(src) ?? { visits: 0, signups: 0 };
    if (e.eventName === "visit") entry.visits += 1;
    sourceMap.set(src, entry);
  }
  for (const u of activeUsers) {
    if (!inRange(u.createdAt, fromIso, toIso)) continue;
    if (u.utmSource || u.referrer) {
      const src = u.utmSource || u.referrer || "direct";
      const entry = sourceMap.get(src) ?? { visits: 0, signups: 0 };
      entry.signups += 1;
      sourceMap.set(src, entry);
    }
  }

  return {
    period: {
      from: fromIso,
      to: toIso,
      prevFrom: query.compare ? prevFromIso : undefined,
      prevTo: query.compare ? prevToIso : undefined,
    },
    kpis: {
      totalUsers: activeUsers.length,
      newSignups,
      prevNewSignups,
      dau,
      wau,
      mau,
      guestRuns: guestRuns > 0 ? guestRuns : null,
      submissions: subs.length,
      prevSubmissions,
      passRate,
      certificatesIssued: db.achievements.length > 0 ? db.achievements.length : null,
      activeCompetitions,
    },
    funnel: [
      { step: "visit", label: "Visits", count: visits > 0 ? visits : null },
      { step: "guest_run", label: "Guest Runs", count: guestRuns > 0 ? guestRuns : null },
      { step: "signup", label: "Signups", count: newSignups },
      { step: "first_submission", label: "First Submission", count: firstSubUsers },
      { step: "first_pass", label: "First Pass", count: firstPassUsers },
      { step: "return_7d", label: "Return in 7d", count: wau },
    ],
    cohorts: [],
    trafficSources: [...sourceMap.entries()]
      .map(([source, v]) => ({ source, ...v }))
      .sort((a, b) => b.visits + b.signups - (a.visits + a.signups))
      .slice(0, 12),
  };
}
