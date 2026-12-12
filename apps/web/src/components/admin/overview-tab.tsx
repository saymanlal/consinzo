"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface OverviewResponse {
  stats: {
    registeredUsers: number;
    publishedChallenges: number;
    totalSubmissions: number;
    pendingAuditReports: number;
  };
  analytics: {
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
  };
  auditReports: Array<{
    id: string;
    missionSlug: string;
    authorUsername: string;
    title: string;
    severity: string;
    affectedComponent: string;
    rootCause: string;
    status: string;
  }>;
}

function fmtMetric(val: number | null, suffix = ""): string {
  if (val === null || val === undefined) return "No data yet";
  return `${val}${suffix}`;
}

export function OverviewTab() {
  const queryClient = useQueryClient();
  const [days, setDays] = useState(30);
  const [compare, setCompare] = useState(true);
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({});
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<OverviewResponse>({
    queryKey: ["admin-overview-v2", days, compare],
    queryFn: async () => {
      const to = new Date().toISOString();
      const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const res = await fetch(
        `/api/v1/admin/overview?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&compare=${compare ? "1" : "0"}`
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? "Failed to load overview.");
      }
      return res.json();
    },
  });

  async function submitReview(reportId: string, decision: "accepted" | "needs_revision") {
    const feedback =
      feedbackById[reportId]?.trim() ||
      (decision === "accepted"
        ? "Verified root cause and remediation PoC."
        : "Please expand the PoC and remediation details.");
    setReviewMsg(null);
    const res = await fetch("/api/v1/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, decision, feedback }),
    });
    if (res.ok) {
      setReviewMsg(`Audit report marked ${decision}.`);
      await queryClient.invalidateQueries({ queryKey: ["admin-overview-v2"] });
    }
  }

  if (isLoading) return <div className="text-xs text-zinc-500">Loading platform overview...</div>;
  if (error || !data) {
    return (
      <Card className="border-red-500/30 p-4 text-xs text-red-300">
        {error instanceof Error ? error.message : "Could not load overview."}
      </Card>
    );
  }

  const k = data.analytics.kpis;
  const kpiCards = [
    { label: "Total Users", value: String(k.totalUsers) },
    {
      label: `New Signups (${days}d)`,
      value: String(k.newSignups),
      sub: k.prevNewSignups !== null ? `Prev period: ${k.prevNewSignups}` : undefined,
    },
    { label: "DAU / WAU / MAU", value: k.dau === null ? "No data yet" : `${k.dau} / ${k.wau} / ${k.mau}` },
    { label: `Guest Runs (${days}d)`, value: fmtMetric(k.guestRuns) },
    {
      label: `Submissions (${days}d)`,
      value: String(k.submissions),
      sub: k.prevSubmissions !== null ? `Prev period: ${k.prevSubmissions}` : undefined,
    },
    { label: "Pass Rate", value: fmtMetric(k.passRate, "%") },
    { label: "Certificates Issued", value: fmtMetric(k.certificatesIssued) },
    { label: "Active Competitions", value: String(k.activeCompetitions) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">Platform Overview</h2>
        <div className="flex items-center gap-2 text-xs">
          {[7, 30, 90].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "primary" : "secondary"}
              onClick={() => setDays(d)}
            >
              {d}d
            </Button>
          ))}
          <label className="ml-2 flex cursor-pointer items-center gap-1.5 text-zinc-400">
            <input
              type="checkbox"
              checked={compare}
              onChange={(e) => setCompare(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900"
            />
            Compare prev
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpiCards.map((c) => (
          <Card key={c.label} className="space-y-1 p-4">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">{c.label}</div>
            <div className="text-xl font-semibold text-white">{c.value}</div>
            {c.sub && <div className="text-[11px] text-zinc-400">{c.sub}</div>}
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Conversion Funnel
          </h3>
          <div className="space-y-2">
            {data.analytics.funnel.map((step) => (
              <div
                key={step.step}
                className="flex items-center justify-between rounded border border-zinc-800/80 bg-zinc-950/60 px-3 py-2 text-xs"
              >
                <span className="text-zinc-300">{step.label}</span>
                <span className="font-mono text-zinc-100">
                  {step.count === null ? "No data yet" : step.count}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Traffic Sources (UTM / Referrer)
          </h3>
          {data.analytics.trafficSources.length === 0 ? (
            <div className="rounded border border-zinc-800/80 bg-zinc-950/60 p-4 text-xs text-zinc-500">
              No data yet
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {data.analytics.trafficSources.map((src) => (
                <div
                  key={src.source}
                  className="flex items-center justify-between rounded border border-zinc-800/80 px-3 py-2"
                >
                  <span className="truncate text-zinc-200">{src.source}</span>
                  <span className="font-mono text-zinc-400">
                    {src.visits} visits / {src.signups} signups
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Retention Cohorts
        </h3>
        {data.analytics.cohorts.length === 0 ? (
          <div className="text-xs text-zinc-500">No data yet</div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="py-2">Cohort</th>
                  <th className="py-2">Users</th>
                  <th className="py-2">D1</th>
                  <th className="py-2">D7</th>
                  <th className="py-2">D30</th>
                </tr>
              </thead>
              <tbody>
                {data.analytics.cohorts.map((c) => (
                  <tr key={c.cohortWeek} className="border-b border-zinc-900">
                    <td className="py-2 font-mono">{c.cohortWeek}</td>
                    <td className="py-2">{c.size}</td>
                    <td className="py-2">{fmtMetric(c.d1Pct, "%")}</td>
                    <td className="py-2">{fmtMetric(c.d7Pct, "%")}</td>
                    <td className="py-2">{fmtMetric(c.d30Pct, "%")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Security Audit Report Queue ({data.stats.pendingAuditReports} pending)
          </h3>
          {reviewMsg && <span className="text-xs text-emerald-400">{reviewMsg}</span>}
        </div>
        {data.auditReports.length === 0 ? (
          <div className="text-xs text-zinc-500">No audit reports submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {data.auditReports.slice(0, 10).map((r) => (
              <div key={r.id} className="space-y-2 rounded border border-zinc-800 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-white">
                    {r.title} <span className="text-zinc-500">by @{r.authorUsername}</span>
                  </div>
                  <Badge tone={r.status === "accepted" ? "green" : "neutral"}>
                    {r.status}
                  </Badge>
                </div>
                <p className="text-zinc-400">{r.rootCause}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={feedbackById[r.id] ?? ""}
                    onChange={(e) =>
                      setFeedbackById((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="Reviewer feedback..."
                    className="max-w-sm"
                  />
                  <Button size="sm" onClick={() => submitReview(r.id, "accepted")}>
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => submitReview(r.id, "needs_revision")}
                  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" /> Needs Revision
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
