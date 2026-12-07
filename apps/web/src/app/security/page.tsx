"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileWarning,
  KeyRound,
  Lightbulb,
  Search,
  Shield,
} from "lucide-react";
import { HINTS_STEP_TEXT, LearnGuide, SOLUTION_STEP_TEXT } from "@/components/learn-guide";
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
      setSubmitErr(json?.error?.message ?? "The report could not be sent. Make sure you are signed in.");
      return;
    }
    setSubmitMsg("Report sent. A reviewer will look at it.");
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

  const scrollToReport = (slug: string) => {
    setMissionSlug(slug);
    document.getElementById("audit-finding-form")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 lg:px-6">
      <header className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="max-w-2xl">
            <div className="cz-page-eyebrow">
              <Shield className="h-3.5 w-3.5" />
              Security Arena
            </div>
            <h1 className="cz-page-title mt-2">
              Find the bug. <b>Then fix it.</b>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Each mission gives you a contract with a real security bug. You either attack it to
              prove the bug, or repair it so the attack stops working.
            </p>
          </div>

          <dl className="cz-figures">
            <div>
              <dt>missions solved</dt>
              <dd>
                {completedLabs.length}/{missions.length}
              </dd>
            </div>
            <div>
              <dt>points earned</dt>
              <dd>{earnedSecurityPoints}</dd>
            </div>
            <div>
              <dt>reports written</dt>
              <dd>{reports.length}</dd>
            </div>
          </dl>
        </div>

        <LearnGuide
          steps={[
            {
              icon: Search,
              title: "Pick a mission",
              text: "Choose a topic below, or just start with a Beginner mission.",
            },
            {
              icon: BookOpen,
              title: "Read the task",
              text: "The mission page explains the bug and what counts as a pass.",
            },
            {
              icon: Code2,
              title: "Attack or fix",
              text: "Press Start. Write your code in the editor and run the tests.",
            },
            { icon: Lightbulb, title: "Stuck? Use hints", text: HINTS_STEP_TEXT },
            { icon: KeyRound, title: "See the solution", text: SOLUTION_STEP_TEXT },
          ]}
        />

        <p className="flex max-w-3xl items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Everything here runs in a safe practice sandbox. Never try these attacks on a real
            project unless its owners have invited you to.
          </span>
        </p>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="cz-section-title">1. Pick a topic</h2>
            <p className="cz-section-lead">
              Each topic is one family of bugs. Click one to show only its missions. Click it
              again to show everything.
            </p>
          </div>
          {trackFilter !== "all" && (
            <button
              type="button"
              onClick={() => setTrackFilter("all")}
              className="cz-mini cz-mini-ghost"
            >
              Show all topics
            </button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SECURITY_TRACKS.map((track) => {
            const active = trackFilter === track.id;
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTrackFilter(active ? "all" : track.id)}
                className="cz-pick"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-violet-500">
                  {track.ecosystem}
                </span>
                <span className="mt-1 block text-sm font-semibold text-zinc-950">{track.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-zinc-600">
                  {track.summary}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="cz-section-title">
              2. Choose a mission
              <span className="font-mono text-xs font-normal text-zinc-500">
                {filteredMissions.length} of {missions.length}
              </span>
            </h2>
            <p className="cz-section-lead">
              <strong className="font-semibold text-zinc-900">Fix</strong> missions ask you to
              repair the contract. <strong className="font-semibold text-zinc-900">Attack</strong>{" "}
              missions ask you to write the exploit that proves the bug.
            </p>
          </div>
          <div className="cz-seg" role="group" aria-label="Mission type">
            {(
              [
                ["all", "All"],
                ["patch", "Fix the bug"],
                ["exploit", "Attack the bug"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={missionFilter === key}
                onClick={() => setMissionFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {missionsLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-44 animate-pulse bg-zinc-100 p-5" />
            ))}
          </div>
        ) : filteredMissions.length === 0 ? (
          <Card className="p-6 text-center text-sm text-zinc-600">
            No missions match this topic and type. Try another topic, or choose All.
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredMissions.map((m) => {
              const isAttack = m.tags.includes("exploit");
              const passed = passedSlugs.has(m.slug);
              return (
                <Card
                  key={m.slug}
                  className="cz-ctile"
                  style={{ "--tier": isAttack ? "#fb7185" : "#38bdf8" } as React.CSSProperties}
                >
                  <span className="cz-ctile-rail" aria-hidden />
                  {passed && (
                    <span className="cz-ctile-done">
                      <CheckCircle2 className="h-3 w-3" />
                      Solved
                    </span>
                  )}
                  <div className={`cz-pop flex flex-wrap items-center gap-1.5 ${passed ? "pr-16" : ""}`}>
                    <Badge tone={isAttack ? "red" : "blue"}>
                      {isAttack ? "Attack the bug" : "Fix the bug"}
                    </Badge>
                    <DifficultyBadge difficulty={m.difficulty} />
                  </div>
                  <Link href={`/challenges/${m.slug}`} className="cz-pop-lg mt-3 block">
                    <h3 className="cz-ctile-title">{m.title}</h3>
                  </Link>
                  <p className="cz-pop mt-1.5 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                    {m.description}
                  </p>
                  <div className="cz-pop mb-4 mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-zinc-500">
                    <span>{m.ecosystem}</span>
                    <span aria-hidden>·</span>
                    <span>{m.scoring.max_points} pts</span>
                  </div>
                  <div className="cz-ctile-foot cz-pop">
                    <div className="flex items-center gap-2">
                      <Link href={`/challenges/${m.slug}`} className="cz-mini cz-mini-ghost">
                        <BookOpen className="h-3 w-3" />
                        Read task
                      </Link>
                      <button
                        type="button"
                        onClick={() => scrollToReport(m.slug)}
                        className="cz-mini cz-mini-ghost"
                      >
                        Write report
                      </button>
                    </div>
                    <Link href={`/workspace/${m.slug}`} className="cz-mini cz-mini-solid">
                      <Code2 className="h-3 w-3" />
                      Start
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">
            <Bug className="h-4 w-4 text-rose-500" />
            3. Practise a bug bounty
          </h2>
          <p className="cz-section-lead">
            A bug bounty is a reward a project pays to someone who reports a real bug. These three
            are pretend programs for practice, so the amounts are not real money.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SIMULATED_BOUNTY_PROGRAMS.map((prog) => (
            <Card
              key={prog.id}
              className="cz-ctile"
              style={{ "--tier": "#fbbf24" } as React.CSSProperties}
            >
              <span className="cz-ctile-rail" aria-hidden />
              <div className="cz-pop flex items-center justify-between gap-2">
                <Badge tone="amber">Practice</Badge>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                  {prog.maxSimulatedBounty}
                </span>
              </div>
              <h3 className="cz-ctile-title cz-pop-lg mt-3">{prog.name}</h3>
              <dl className="cz-pop mb-4 mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-600">
                <div>
                  <dt className="inline font-semibold text-zinc-900">Look at: </dt>
                  <dd className="inline">{prog.inScope.join("; ")}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-zinc-900">Does not count: </dt>
                  <dd className="inline">{prog.outOfScope.join("; ")}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-zinc-900">Your job: </dt>
                  <dd className="inline">{prog.rulesOfEngagement}</dd>
                </div>
              </dl>
              <div className="cz-ctile-foot cz-pop">
                <button
                  type="button"
                  onClick={() => scrollToReport(prog.missionSlug)}
                  className="cz-mini cz-mini-ghost"
                >
                  Write report
                </button>
                <Link href={`/workspace/${prog.missionSlug}`} className="cz-mini cz-mini-solid">
                  <Code2 className="h-3 w-3" />
                  Open sandbox
                </Link>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-zinc-950">How a security researcher works</h3>
            <ol className="grid gap-2 text-xs text-zinc-700 sm:grid-cols-2">
              {VULNERABILITY_WORKFLOW_STEPS.map((step) => (
                <li key={step} className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2">
                  {step}
                </li>
              ))}
            </ol>
          </Card>
          <Card className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-zinc-950">Real bug bounty sites</h3>
            <p className="text-xs text-zinc-600">
              When you are ready for real programs, these are the places that list them.
            </p>
            <div className="space-y-2">
              {AUTHORIZED_BOUNTY_DIRECTORIES.map((dir) => (
                <a
                  key={dir.name}
                  href={dir.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-3 py-2 text-xs hover:bg-zinc-50"
                >
                  <span>
                    <span className="block font-semibold text-zinc-900">{dir.name}</span>
                    <span className="block text-[11px] text-zinc-500">{dir.focus}</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                </a>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section id="audit-finding-form" className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 p-6">
          <h2 className="cz-section-title">
            <FileWarning className="h-4 w-4 text-violet-500" />
            4. Write a bug report
          </h2>
          <p className="cz-section-lead">
            Found a bug in a mission? Describe it the way a professional would: what is wrong, how
            an attacker uses it, and how to fix it. You need to be signed in to send it.
          </p>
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
                <label className="block font-medium text-zinc-700 mb-1">Short title</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="State update after external ETH call in withdraw()"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Where is the bug?</label>
                <Input
                  required
                  value={affectedComponent}
                  onChange={(e) => setAffectedComponent(e.target.value)}
                  placeholder="VulnerableVault.sol:withdraw()"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">What is wrong? (at least 20 characters)</label>
              <Textarea
                required
                rows={2}
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="Explain the mistake in the code..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">How would an attacker use it?</label>
                <Textarea
                  required
                  rows={2}
                  value={attackScenario}
                  onChange={(e) => setAttackScenario(e.target.value)}
                  placeholder="Step by step, what the attacker does..."
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">What is the damage?</label>
                <Textarea
                  required
                  rows={2}
                  value={impact}
                  onChange={(e) => setImpact(e.target.value)}
                  placeholder="For example: all deposited ETH can be stolen..."
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">Code that proves it</label>
              <Textarea
                required
                rows={3}
                className="font-mono text-xs"
                value={proofOfConcept}
                onChange={(e) => setProofOfConcept(e.target.value)}
                placeholder="Paste the test or attack contract..."
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-700 mb-1">How to fix it</label>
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

            <Button type="submit">Send report</Button>
          </form>
        </Card>

        <Card className="lg:col-span-2 p-6">
          <h3 className="text-sm font-semibold text-zinc-950">Your reports</h3>
          <div className="mt-4 space-y-3">
            {reports.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No reports yet. Sign in to write one and see it here.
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
                      Show proof and fix
                    </summary>
                    <div className="mt-2 space-y-2 rounded bg-zinc-50 p-2.5">
                      <pre className="overflow-x-auto font-mono text-[11px] text-zinc-800 whitespace-pre-wrap">
                        {r.proofOfConcept}
                      </pre>
                      <p className="text-zinc-700">
                        <span className="font-semibold">Fix:</span>{" "}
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
