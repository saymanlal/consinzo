"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Power, RefreshCw, Search } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface AdminSubmission {
  id: string;
  userId: string;
  username: string;
  challengeSlug: string;
  status: string;
  score: number;
  maxPoints: number;
  passed: boolean;
  compiled: boolean;
  durationMs: number;
  averageGasUsed: number | null;
  runnerName: string;
  compilerVersion: string;
  sanitizedLogs: string[];
  submittedFiles: Array<{ path: string; content: string }>;
  createdAt: string;
}

interface RunnerHealthResponse {
  controls: {
    killSwitches: Record<string, boolean>;
    rateLimits: {
      guestRunsPerHour: number;
      accountRunsPerHour: number;
      submissionRunsPerHour: number;
    };
  };
  totalEvents: number;
  perChain: Array<{
    ecosystem: string;
    runs: number;
    failures: number;
    timeouts: number;
    avgLatencyMs: number;
    queueDepth: number;
  }>;
  topUsers: Array<{ userId: string; runs: number }>;
}

const KNOWN_CHAINS = ["ethereum-evm", "near", "solana", "aptos", "sui", "cairo"];

export function SubmissionsRunnersTab({ permissions }: { permissions: string[] }) {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [inspected, setInspected] = useState<AdminSubmission | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const canReadSubmissions = permissions.includes("submissions:read");
  const canRegrade = permissions.includes("submissions:regrade");
  const canReadRunners = permissions.includes("runners:read");
  const canControlRunners = permissions.includes("runners:control");

  const { data: subData, isLoading: subLoading } = useQuery<{
    items: AdminSubmission[];
    total: number;
    page: number;
    pageSize: number;
  }>({
    queryKey: ["admin-submissions", q, statusFilter, page],
    enabled: canReadSubmissions,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/submissions?${params.toString()}`);
      if (!res.ok) return { items: [], total: 0, page: 1, pageSize: 20 };
      return res.json();
    },
  });

  const { data: runnerData, isLoading: runnerLoading } = useQuery<RunnerHealthResponse>({
    queryKey: ["admin-runners"],
    enabled: canReadRunners,
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/runners");
      if (!res.ok) throw new Error("Failed to load runner health");
      return res.json();
    },
  });

  const [guestLimit, setGuestLimit] = useState<string>("");
  const [accountLimit, setAccountLimit] = useState<string>("");
  const [subLimit, setSubLimit] = useState<string>("");

  async function handleRegrade(submissionId: string) {
    setNotice(null);
    const res = await fetch("/api/v1/admin/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submissionId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Re-grade failed." });
      return;
    }
    setNotice({ tone: "ok", text: `Submission ${submissionId.slice(0, 8)} queued for re-grade.` });
    await queryClient.invalidateQueries({ queryKey: ["admin-submissions"] });
  }

  async function handleToggleKillSwitch(chain: string, currentKilled: boolean) {
    const actionLabel = currentKilled ? "ENABLE" : "KILL";
    if (!window.confirm(`${actionLabel} runner for ${chain}?`)) return;
    setNotice(null);
    const nextSwitches = {
      ...(runnerData?.controls.killSwitches ?? {}),
      [chain]: !currentKilled,
    };
    const res = await fetch("/api/v1/admin/runners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ killSwitches: nextSwitches }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Failed to update kill switch." });
      return;
    }
    setNotice({ tone: "ok", text: `Runner for ${chain} ${!currentKilled ? "killed" : "enabled"}.` });
    await queryClient.invalidateQueries({ queryKey: ["admin-runners"] });
  }

  async function handleSaveRateLimits(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const payload: Record<string, number> = {};
    if (guestLimit !== "") payload.guestRunsPerHour = Number(guestLimit);
    if (accountLimit !== "") payload.accountRunsPerHour = Number(accountLimit);
    if (subLimit !== "") payload.submissionRunsPerHour = Number(subLimit);

    const res = await fetch("/api/v1/admin/runners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimits: payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Failed to update rate limits." });
      return;
    }
    setNotice({ tone: "ok", text: "Rate limits updated." });
    await queryClient.invalidateQueries({ queryKey: ["admin-runners"] });
  }

  const totalPages = Math.max(1, Math.ceil((subData?.total ?? 0) / 20));

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`rounded border px-3 py-2 text-xs ${
            notice.tone === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/40 bg-red-500/10 text-red-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      {canReadRunners && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Activity className="h-4 w-4 text-emerald-400" /> Runner Health & Chain Usage
              </h3>
              <Badge tone="neutral">{runnerData?.totalEvents ?? 0} events</Badge>
            </div>
            {runnerLoading ? (
              <div className="text-xs text-zinc-500">Loading runner telemetry...</div>
            ) : (runnerData?.perChain ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No data yet</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-1.5">Chain</th>
                    <th className="py-1.5">Runs</th>
                    <th className="py-1.5">Failures</th>
                    <th className="py-1.5">Timeouts</th>
                    <th className="py-1.5">Avg Latency</th>
                    <th className="py-1.5">Queue</th>
                  </tr>
                </thead>
                <tbody>
                  {runnerData?.perChain.map((c) => (
                    <tr key={c.ecosystem} className="border-b border-zinc-900">
                      <td className="py-1.5 font-medium text-white">{c.ecosystem}</td>
                      <td className="py-1.5 text-zinc-300">{c.runs}</td>
                      <td className="py-1.5 text-red-300">{c.failures}</td>
                      <td className="py-1.5 text-amber-300">{c.timeouts}</td>
                      <td className="py-1.5 text-zinc-300">{c.avgLatencyMs}ms</td>
                      <td className="py-1.5 text-zinc-300">{c.queueDepth}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {(runnerData?.topUsers ?? []).length > 0 && (
              <div className="pt-2 text-[11px] text-zinc-400">
                Top users:{" "}
                {runnerData?.topUsers
                  .slice(0, 5)
                  .map((u) => `${u.userId.slice(0, 8)} (${u.runs})`)
                  .join(", ")}
              </div>
            )}
          </Card>

          <Card className="space-y-4 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Power className="h-4 w-4 text-amber-400" /> Chain Kill Switches & Rate Limits
            </h3>

            <div className="flex flex-wrap gap-2">
              {KNOWN_CHAINS.map((chain) => {
                const killed = Boolean(runnerData?.controls.killSwitches?.[chain]);
                return (
                  <Button
                    key={chain}
                    size="sm"
                    variant={killed ? "primary" : "secondary"}
                    disabled={!canControlRunners}
                    onClick={() => handleToggleKillSwitch(chain, killed)}
                    className={killed ? "border-red-500 bg-red-600/80 text-white" : ""}
                  >
                    {chain}: {killed ? "KILLED" : "Active"}
                  </Button>
                );
              })}
            </div>

            <form onSubmit={handleSaveRateLimits} className="grid gap-2 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Guest / hr (now: {runnerData?.controls.rateLimits.guestRunsPerHour ?? 10})
                </label>
                <Input
                  type="number"
                  value={guestLimit}
                  onChange={(e) => setGuestLimit(e.target.value)}
                  placeholder={String(runnerData?.controls.rateLimits.guestRunsPerHour ?? 10)}
                  disabled={!canControlRunners}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Account / hr (now: {runnerData?.controls.rateLimits.accountRunsPerHour ?? 120})
                </label>
                <Input
                  type="number"
                  value={accountLimit}
                  onChange={(e) => setAccountLimit(e.target.value)}
                  placeholder={String(runnerData?.controls.rateLimits.accountRunsPerHour ?? 120)}
                  disabled={!canControlRunners}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Submit / hr (now: {runnerData?.controls.rateLimits.submissionRunsPerHour ?? 60})
                </label>
                <Input
                  type="number"
                  value={subLimit}
                  onChange={(e) => setSubLimit(e.target.value)}
                  placeholder={String(runnerData?.controls.rateLimits.submissionRunsPerHour ?? 60)}
                  disabled={!canControlRunners}
                />
              </div>
              {canControlRunners && (
                <div className="sm:col-span-3 flex justify-end">
                  <Button type="submit" size="sm">
                    Save Rate Limits
                  </Button>
                </div>
              )}
            </form>
          </Card>
        </div>
      )}

      {canReadSubmissions && (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">Submission Browser</h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                <Input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Username, challenge, ID..."
                  className="pl-8"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="">All Statuses</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="queued">Queued</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>

          {subLoading ? (
            <div className="text-xs text-zinc-500">Loading submissions...</div>
          ) : (subData?.items ?? []).length === 0 ? (
            <div className="text-xs text-zinc-500">No submissions found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-2">User</th>
                    <th className="py-2">Challenge</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Score</th>
                    <th className="py-2">Gas / Time</th>
                    <th className="py-2">Runner</th>
                    <th className="py-2">Submitted</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subData?.items.map((s) => (
                    <tr key={s.id} className="border-b border-zinc-900">
                      <td className="py-2 text-white">@{s.username || s.userId.slice(0, 8)}</td>
                      <td className="py-2 font-mono text-[11px] text-zinc-300">{s.challengeSlug}</td>
                      <td className="py-2">
                        <Badge tone={s.passed ? "green" : s.status === "queued" ? "amber" : "red"}>
                          {s.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-zinc-300">
                        {s.score}/{s.maxPoints}
                      </td>
                      <td className="py-2 text-zinc-400">
                        {s.averageGasUsed ? `${s.averageGasUsed} gas` : "—"} · {s.durationMs}ms
                      </td>
                      <td className="py-2 text-zinc-400">{s.runnerName || "—"}</td>
                      <td className="py-2 text-zinc-500">
                        {new Date(s.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="secondary" onClick={() => setInspected(s)}>
                            Inspect
                          </Button>
                          {canRegrade && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleRegrade(s.id)}
                            >
                              <RefreshCw className="mr-1 h-3 w-3" /> Re-grade
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              Page {page} of {totalPages} ({subData?.total ?? 0} total)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {inspected && (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">
              Submission {inspected.id} (@{inspected.username} · {inspected.challengeSlug})
            </h4>
            <Button size="sm" variant="secondary" onClick={() => setInspected(null)}>
              Close
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-400">
                Submitted Code (untrusted — rendered as plain text)
              </div>
              {inspected.submittedFiles.length === 0 ? (
                <div className="text-xs text-zinc-500">No files stored.</div>
              ) : (
                inspected.submittedFiles.map((f) => (
                  <div key={f.path} className="mb-2">
                    <div className="font-mono text-[10px] text-zinc-500">{f.path}</div>
                    <pre className="max-h-64 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[11px] text-zinc-200">
                      {f.content}
                    </pre>
                  </div>
                ))
              )}
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-400">Sanitized Output Logs</div>
              <pre className="max-h-64 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[11px] text-zinc-300">
                {inspected.sanitizedLogs.length > 0
                  ? inspected.sanitizedLogs.join("\n")
                  : "No output logs."}
              </pre>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
