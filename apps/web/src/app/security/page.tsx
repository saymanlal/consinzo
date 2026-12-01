"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Bug, CheckCircle2, Code2, ExternalLink, FileWarning, Shield } from "lucide-react";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { Badge, Button, Card, Input, Textarea } from "@consinzo/ui";
import {
  AUTHORIZED_BOUNTY_DIRECTORIES,
  SECURITY_TRACKS,
  SIMULATED_BOUNTY_PROGRAMS,
  VULNERABILITY_WORKFLOW_STEPS,
} from "@/lib/security-curriculum";

interface ChallengeSummary {
  slug: string;
  title: string;
  ecosystem: string;
  description: string;
  difficulty: string;
  tags: string[];
  scoring: { max_points: number };
}

interface AuditReport {
  id: string;
  missionSlug: string;
  title: string;
  severity: string;
  affectedComponent: string;
  rootCause: string;
  proofOfConcept: string;
  recommendedRemediation: string;
  status: string;
  reviewerFeedback?: string;
  createdAt: string;
}

export default function SecurityArenaPage() {
  const queryClient = useQueryClient();
  const [missionFilter, setMissionFilter] = useState<"all" | "exploit" | "patch">("all");
  const [trackFilter, setTrackFilter] = useState<string>("all");
  const [missionSlug, setMissionSlug] = useState("reentrancy-vault-defense");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("high");
  const [affectedComponent, setAffectedComponent] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [attackScenario, setAttackScenario] = useState("");
  const [impact, setImpact] = useState("");
  const [proofOfConcept, setProofOfConcept] = useState("");
  const [recommendedRemediation, setRecommendedRemediation] = useState("");
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const { data: missionsData, isLoading: missionsLoading } = useQuery<{ challenges: ChallengeSummary[] }>({
    queryKey: ["security-missions"],
    queryFn: async () => {
      const res = await fetch("/api/v1/challenges?security=true");
      return res.json();
    },
  });

  const { data: reportsData } = useQuery<{ reports: AuditReport[] }>({
    queryKey: ["audit-reports"],
    queryFn: async () => {
      const res = await fetch("/api/v1/security/audit-reports");
      return res.json();
    },
  });

  const { data: meData } = useQuery<{
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );

  async function handleAuditSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitErr(null);
    setSubmitMsg(null);
    const res = await fetch("/api/v1/security/audit-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        missionSlug,
        title,
        severity,
        affectedComponent,
        rootCause,
        attackScenario,
        impact,
        proofOfConcept,
        recommendedRemediation,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setSubmitErr(json?.error?.message ?? "Failed to submit audit finding (ensure you are signed in).");
      return;
    }
    setSubmitMsg("Audit finding submitted to the security review queue.");
    setTitle("");
    setAffectedComponent("");
    setRootCause("");
    setAttackScenario("");
    setImpact("");
    setProofOfConcept("");
    setRecommendedRemediation("");
    await queryClient.invalidateQueries({ queryKey: ["audit-reports"] });
  }

  const missions = useMemo(() => missionsData?.challenges ?? [], [missionsData?.challenges]);
  const selectedTrack = SECURITY_TRACKS.find((t) => t.id === trackFilter);

  const filteredMissions = useMemo(
    () =>
      missions.filter((m) => {
        if (missionFilter === "exploit" && !m.tags.includes("exploit")) return false;
        if (missionFilter === "patch" && m.tags.includes("exploit")) return false;
        if (selectedTrack) {
          const hay = `${m.slug} ${m.title} ${m.ecosystem} ${m.tags.join(" ")}`.toLowerCase();
          if (!selectedTrack.matchTags.some((tag) => hay.includes(tag))) return false;
        }
        return true;
      }),
    [missions, missionFilter, selectedTrack]
  );

  const reports = reportsData?.reports ?? [];
  const completedLabs = missions.filter((m) => passedSlugs.has(m.slug));
  const earnedSecurityPoints = completedLabs.reduce((acc, m) => acc + m.scoring.max_points, 0);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-8">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-red-700">
          <Shield className="h-4 w-4" />
          Security Arena &amp; Bug Bounty Center
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Exploit Defense, Auditing &amp; Vulnerability Research
        </h1>
        <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
          Reproduce real vulnerability classes in isolated sandboxes, patch vulnerable contracts
          against adversarial tests, and submit structured audit findings for human security review.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 max-w-2xl">
          <div className="rounded border border-zinc-200 bg-white px-3.5 py-2.5">
            <div className="text-[11px] font-mono uppercase text-zinc-500">Labs Completed</div>
            <div className="mt-0.5 text-lg font-semibold text-zinc-950">
              {completedLabs.length} / {missions.length}
            </div>
          </div>
          <div className="rounded border border-zinc-200 bg-white px-3.5 py-2.5">
            <div className="text-[11px] font-mono uppercase text-zinc-500">Security Points</div>
            <div className="mt-0.5 text-lg font-semibold text-zinc-950">{earnedSecurityPoints}</div>
          </div>
          <div className="rounded border border-zinc-200 bg-white px-3.5 py-2.5">
            <div className="text-[11px] font-mono uppercase text-zinc-500">Audit Reports</div>
            <div className="mt-0.5 text-lg font-semibold text-zinc-950">{reports.length}</div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 max-w-3xl">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            All exploit exercises run strictly in local/isolated sandboxes. Never test exploits
            against external systems outside an explicitly authorized bug bounty scope.
          </span>
        </div>
      </div>

      {/* Security Research Tracks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-950">Vulnerability Research Tracks</h2>
          {trackFilter !== "all" && (
            <button
              type="button"
              onClick={() => setTrackFilter("all")}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Clear track filter
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SECURITY_TRACKS.map((track) => {
            const active = trackFilter === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setTrackFilter(active ? "all" : track.id)}
                className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                  active
                    ? "border-blue-600 bg-blue-50/40"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {track.ecosystem}
                </div>
                <div className="mt-1 text-xs font-semibold text-zinc-950">{track.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{track.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-950">
            Security Missions ({filteredMissions.length} / {missions.length})
          </h2>
          <div className="inline-flex rounded-md border border-zinc-200 bg-white p-1 text-xs">
            {(
              [
                ["all", "All Missions"],
                ["patch", "Blue-Team (Patch)"],
                ["exploit", "Red-Team (Exploit)"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMissionFilter(key)}
                className={`rounded px-3 py-1 font-medium cursor-pointer ${
                  missionFilter === key ? "bg-slate-900 text-white" : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {missionsLoading ? (
          <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-44 animate-pulse bg-zinc-100 p-5" />
            ))}
          </div>
        ) : filteredMissions.length === 0 ? (
          <Card className="mt-3 p-6 text-center text-xs text-zinc-500">
            No security missions match the selected track and mode filter.
          </Card>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredMissions.map((m) => (
              <Card key={m.slug} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">{m.ecosystem}</Badge>
                      <Badge tone={m.tags.includes("exploit") ? "red" : "blue"}>
                        {m.tags.includes("exploit") ? "Red-Team Exploit" : "Blue-Team Patch"}
                      </Badge>
                      {passedSlugs.has(m.slug) && (
                        <Badge tone="green">
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Passed
                        </Badge>
                      )}
                    </div>
                    <DifficultyBadge difficulty={m.difficulty} />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-zinc-950">{m.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-600">{m.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <span className="font-mono text-xs text-zinc-500">{m.scoring.max_points} pts</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMissionSlug(m.slug);
                        document
                          .getElementById("audit-finding-form")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="rounded border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      Write Finding
                    </button>
                    <Link
                      href={`/workspace/${m.slug}`}
                      className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      Launch Mission
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Simulated Bug Bounty Programs & Workflow */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Bug className="h-4 w-4 text-red-700" />
          <h2 className="text-base font-semibold text-zinc-950">Simulated Bug Bounty Programs</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {SIMULATED_BOUNTY_PROGRAMS.map((prog) => (
            <Card key={prog.id} className="p-5 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-950">{prog.name}</span>
                  <Badge tone="amber">Simulation</Badge>
                </div>
                <div className="font-mono text-[11px] text-emerald-700">{prog.maxSimulatedBounty}</div>
                <div className="text-xs text-zinc-700">
                  <span className="font-semibold">In-Scope:</span> {prog.inScope.join("; ")}
                </div>
                <div className="text-xs text-zinc-500">
                  <span className="font-semibold">Out-of-Scope:</span> {prog.outOfScope.join("; ")}
                </div>
                <p className="text-[11px] text-zinc-600">{prog.rulesOfEngagement}</p>
              </div>
              <div className="flex items-center gap-2 border-t border-zinc-100 pt-3">
                <Link
                  href={`/workspace/${prog.missionSlug}`}
                  className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Open Sandbox
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMissionSlug(prog.missionSlug);
                    document
                      .getElementById("audit-finding-form")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Draft Finding
                </button>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-zinc-950">Professional Vulnerability Research Workflow</h3>
            <div className="grid gap-2 sm:grid-cols-2 text-xs text-zinc-700">
              {VULNERABILITY_WORKFLOW_STEPS.map((step) => (
                <div key={step} className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-[11px]">
                  {step}
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-zinc-950">Authorized Public Bug Bounty Directories</h3>
            <div className="space-y-2">
              {AUTHORIZED_BOUNTY_DIRECTORIES.map((dir) => (
                <div key={dir.name} className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-3 py-2 text-xs">
                  <div>
                    <div className="font-semibold text-zinc-900">{dir.name}</div>
                    <div className="text-[11px] text-zinc-500">{dir.focus}</div>
                  </div>
                  <a
                    href={dir.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline shrink-0"
                  >
                    Visit
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section id="audit-finding-form" className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <FileWarning className="h-4 w-4 text-zinc-700" />
            Submit Structured Audit Finding
          </div>
          <form onSubmit={handleAuditSubmit} className="mt-4 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Mission</label>
                <select
                  value={missionSlug}
                  onChange={(e) => setMissionSlug(e.target.value)}
                  className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm"
                >
                  {missions.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="informational">Informational</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Finding Title</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="State update after external ETH call in withdraw()"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Affected Component</label>
                <Input
                  required
                  value={affectedComponent}
                  onChange={(e) => setAffectedComponent(e.target.value)}
                  placeholder="VulnerableVault.sol:withdraw()"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">Root Cause (min 20 chars)</label>
              <Textarea
                required
                rows={2}
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="Describe the flawed invariant or ordering..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Attack Scenario</label>
                <Textarea
                  required
                  rows={2}
                  value={attackScenario}
                  onChange={(e) => setAttackScenario(e.target.value)}
                  placeholder="Step-by-step attacker sequence..."
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Impact</label>
                <Textarea
                  required
                  rows={2}
                  value={impact}
                  onChange={(e) => setImpact(e.target.value)}
                  placeholder="Quantify fund loss or privilege escalation..."
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">Proof of Concept</label>
              <Textarea
                required
                rows={3}
                className="font-mono text-xs"
                value={proofOfConcept}
                onChange={(e) => setProofOfConcept(e.target.value)}
                placeholder="Foundry / Solidity PoC snippet..."
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">Recommended Remediation</label>
              <Textarea
                required
                rows={2}
                value={recommendedRemediation}
                onChange={(e) => setRecommendedRemediation(e.target.value)}
                placeholder="Apply CEI pattern and ReentrancyGuard..."
              />
            </div>

            {submitErr && (
              <div className="rounded border border-red-200 bg-red-50 p-2.5 text-red-800">
                {submitErr}
              </div>
            )}
            {submitMsg && (
              <div className="rounded border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-800">
                {submitMsg}
              </div>
            )}

            <Button type="submit">Submit Audit Report</Button>
          </form>
        </Card>

        <Card className="lg:col-span-2 p-6">
          <h3 className="text-sm font-semibold text-zinc-950">Your Audit Submissions</h3>
          <div className="mt-4 space-y-3">
            {reports.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No audit findings submitted yet (sign in to view or submit).
              </p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="rounded border border-zinc-200 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900">{r.title}</span>
                    <Badge tone={r.status === "accepted" ? "green" : "amber"}>{r.status}</Badge>
                  </div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    {r.missionSlug} · {r.severity.toUpperCase()} · {r.affectedComponent}
                  </div>
                  <p className="text-zinc-700">{r.rootCause}</p>
                  <details className="pt-1">
                    <summary className="cursor-pointer font-medium text-blue-700 hover:underline">
                      View PoC &amp; Remediation
                    </summary>
                    <div className="mt-2 space-y-2 rounded bg-zinc-50 p-2.5">
                      <pre className="overflow-x-auto font-mono text-[11px] text-zinc-800 whitespace-pre-wrap">
                        {r.proofOfConcept}
                      </pre>
                      <p className="text-zinc-700">
                        <span className="font-semibold">Remediation:</span>{" "}
                        {r.recommendedRemediation}
                      </p>
                    </div>
                  </details>
                  {r.reviewerFeedback && (
                    <div className="mt-2 rounded bg-zinc-50 p-2 text-zinc-700">
                      Reviewer: {r.reviewerFeedback}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
