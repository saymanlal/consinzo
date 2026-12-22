"use client";

import React, { useMemo, useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  Crosshair,
  ExternalLink,
  FileWarning,
  Lightbulb,
  ScrollText,
  Search,
  Shield,
  Wrench,
} from "lucide-react";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { HINTS_STEP_TEXT, LearnGuide, SOLUTION_STEP_TEXT } from "@/components/learn-guide";
import { getDifficultyMeta } from "@/lib/difficulty";
import { Badge, Button, Card, Input, Textarea } from "@consinzo/ui";
import {
  AUTHORIZED_BOUNTY_DIRECTORIES,
  SECURITY_TRACKS,
  SEVERITY_LEVELS,
  SIMULATED_BOUNTY_PROGRAMS,
  VULNERABILITY_WORKFLOW_STEPS,
  securityTrackFor,
  severityForDifficulty,
  type SeverityId,
} from "@/lib/security-curriculum";

const ECOSYSTEM_NAMES = new Map<string, string>(ECOSYSTEM_REGISTRY.map((eco) => [eco.id, eco.name]));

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
  const [severityFilter, setSeverityFilter] = useState<"all" | SeverityId>("all");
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

  // Easiest hunts first, so a newcomer meets the Low bounties at the top of the board.
  const filteredMissions = useMemo(
    () =>
      [...missions]
        .sort((a, b) => getDifficultyMeta(a.difficulty).rank - getDifficultyMeta(b.difficulty).rank)
        .filter((m) => {
        if (missionFilter === "exploit" && !m.tags.includes("exploit")) return false;
        if (missionFilter === "patch" && m.tags.includes("exploit")) return false;
        if (severityFilter !== "all" && severityForDifficulty(m.difficulty).id !== severityFilter) {
          return false;
        }
        if (selectedTrack) {
          const hay = `${m.slug} ${m.title} ${m.ecosystem} ${m.tags.join(" ")}`.toLowerCase();
          if (!selectedTrack.matchTags.some((tag) => hay.includes(tag))) return false;
        }
        return true;
      }),
    [missions, missionFilter, selectedTrack, severityFilter]
  );

  const reports = reportsData?.reports ?? [];
  const completedLabs = missions.filter((m) => passedSlugs.has(m.slug));
  const earnedSecurityPoints = completedLabs.reduce((acc, m) => acc + m.scoring.max_points, 0);
  const totalPoints = missions.reduce((acc, m) => acc + m.scoring.max_points, 0);
  const openCount = missions.length - completedLabs.length;
  const missionBySlug = new Map(missions.map((m) => [m.slug, m]));

  // How many missions sit in each topic and each severity, for the board's own labels.
  const trackCounts = new Map<string, number>();
  for (const track of SECURITY_TRACKS) {
    trackCounts.set(
      track.id,
      missions.filter((m) => {
        const hay = `${m.slug} ${m.title} ${m.ecosystem} ${m.tags.join(" ")}`.toLowerCase();
        return track.matchTags.some((tag) => hay.includes(tag));
      }).length
    );
  }
  const classCount = SECURITY_TRACKS.filter((t) => (trackCounts.get(t.id) ?? 0) > 0).length;
  const severityStats = SEVERITY_LEVELS.map((level) => {
    const inLevel = missions.filter((m) => severityForDifficulty(m.difficulty).id === level.id);
    const points = inLevel.map((m) => m.scoring.max_points);
    return {
      level,
      count: inLevel.length,
      minPoints: points.length ? Math.min(...points) : 0,
      maxPoints: points.length ? Math.max(...points) : 0,
    };
  });
  const filtersActive = trackFilter !== "all" || severityFilter !== "all" || missionFilter !== "all";

  const scrollToReport = (slug: string) => {
    setMissionSlug(slug);
    document.getElementById("audit-finding-form")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 lg:px-6">
      <header className="space-y-6">
        <div className="cz-bhero">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="cz-page-eyebrow">
                  <Shield className="h-3.5 w-3.5" />
                  Security Arena · Bounty board
                </span>
                {missions.length > 0 && (
                  <span className="cz-bhero-live">
                    {openCount} bount{openCount === 1 ? "y" : "ies"} open
                  </span>
                )}
              </div>
              <h1 className="cz-page-title mt-3 sm:text-4xl">
                Hunt the bug. <b>Claim the bounty.</b>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                A bug bounty is a reward for finding a security hole before a thief does. Every
                listing below is a smart contract (a program on a blockchain) with one real bug
                in it. Prove the bug or patch it, and the bounty is yours.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                Bounties here are paid in platform points that count on the leaderboard. They are
                not money.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href="#bounty-board" className="cz-mini cz-mini-solid px-5 py-2.5 text-sm">
                  <Crosshair className="h-4 w-4" />
                  Browse open bounties
                </a>
                <a href="#audit-finding-form" className="cz-mini cz-mini-ghost">
                  <ScrollText className="h-3 w-3" />
                  File a report
                </a>
              </div>
            </div>

            <dl className="cz-bstats">
              <div className="cz-bstat">
                <dd>{missions.length}</dd>
                <dt>bounties listed, one bug in each</dt>
              </div>
              <div className="cz-bstat">
                <dd>{classCount}</dd>
                <dt>vulnerability classes (families of bugs)</dt>
              </div>
              <div className="cz-bstat">
                <dd>
                  {totalPoints.toLocaleString("en-US")}
                  <small>pts</small>
                </dd>
                <dt>points available across the board</dt>
              </div>
              <div className="cz-bstat">
                <dd>
                  {completedLabs.length}
                  <small>
                    solved · {earnedSecurityPoints.toLocaleString("en-US")} pts
                  </small>
                </dd>
                <dt>
                  your haul so far, {reports.length} report{reports.length === 1 ? "" : "s"} filed
                </dt>
              </div>
            </dl>
          </div>
        </div>

        <LearnGuide
          title="How a hunt works"
          steps={[
            {
              icon: Search,
              title: "Recon: read the code",
              text: "Open a bounty and read its brief and contract. Recon means looking for the weak spot first.",
            },
            {
              icon: Bug,
              title: "Reproduce the exploit",
              text: "Make the bug happen in the sandbox. An exploit is code that proves the bug is real.",
            },
            {
              icon: Wrench,
              title: "Patch it",
              text: "Change the contract so the attack fails. Run the tests until they all pass.",
            },
            {
              icon: ScrollText,
              title: "Submit your report",
              text: "Write up what was wrong, the proof and the fix. A reviewer reads it.",
            },
            {
              icon: Lightbulb,
              title: "Stuck? Use hints",
              text: HINTS_STEP_TEXT,
            },
          ]}
        />

        <div className="grid gap-3 lg:grid-cols-2">
          <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Everything here runs in a safe practice sandbox. Never try these attacks on a real
              project unless its owners have invited you to.
            </span>
          </p>
          <p className="cz-plain">
            <Lightbulb />
            <span>{SOLUTION_STEP_TEXT}</span>
          </p>
        </div>
      </header>

      <section id="bounty-board" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="cz-section-title">
              <Crosshair className="h-4 w-4 text-zinc-500" />
              Open bounties
              <span className="font-mono text-xs font-normal text-zinc-500">
                {filteredMissions.length} of {missions.length}
              </span>
            </h2>
            <p className="cz-section-lead">
              Narrow the board by severity, by kind of bug, or by whether you attack or fix.
              Press a tile again to switch that filter off.
            </p>
          </div>
          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setTrackFilter("all");
                setSeverityFilter("all");
                setMissionFilter("all");
              }}
              className="cz-mini cz-mini-ghost"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Severity
          </h3>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[...severityStats].reverse().map(({ level, count, minPoints, maxPoints }) => {
              const active = severityFilter === level.id;
              return (
                <button
                  key={level.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeverityFilter(active ? "all" : level.id)}
                  className="cz-pick cz-sevpick"
                  style={{ "--sev": level.color } as React.CSSProperties}
                >
                  <span className="cz-sev">{level.label}</span>
                  <span className="mt-2 block text-sm font-semibold text-zinc-950">
                    {count} bount{count === 1 ? "y" : "ies"}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-zinc-600">
                    {level.levels} level{level.levels.includes(" and ") ? "s" : ""}
                    {count > 0 && (
                      <>
                        {" · "}
                        {minPoints === maxPoints ? `${maxPoints} pts` : `${minPoints} to ${maxPoints} pts`}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-zinc-500">
            How we set severity: it follows the mission&apos;s difficulty level, as shown on each
            tile. It tells you how hard the hunt is. On a real bounty program, severity means how
            much damage the bug could do.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Vulnerability class
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                  <span className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    <span>{track.ecosystem}</span>
                    <span className="text-zinc-500">
                      {trackCounts.get(track.id) ?? 0} bount
                      {(trackCounts.get(track.id) ?? 0) === 1 ? "y" : "ies"}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-zinc-950">{track.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-zinc-600">
                    {track.summary}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-xs leading-relaxed text-zinc-600">
            <strong className="font-semibold text-zinc-900">Fix</strong> bounties ask you to
            repair the contract. <strong className="font-semibold text-zinc-900">Attack</strong>{" "}
            bounties ask you to write the exploit that proves the bug.
          </p>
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
              <Card key={i} className="h-56 animate-pulse bg-zinc-100 p-5" />
            ))}
          </div>
        ) : filteredMissions.length === 0 ? (
          <Card className="p-6 text-center text-sm text-zinc-600">
            No bounties match these filters. Switch one off, or press Clear filters.
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredMissions.map((m) => {
              const isAttack = m.tags.includes("exploit");
              const passed = passedSlugs.has(m.slug);
              const sev = severityForDifficulty(m.difficulty);
              const track = securityTrackFor(m);
              return (
                <Card
                  key={m.slug}
                  className="cz-ctile"
                  style={{ "--tier": sev.color } as React.CSSProperties}
                >
                  <span className="cz-ctile-rail" aria-hidden />
                  {passed && (
                    <span className="cz-ctile-done">
                      <CheckCircle2 className="h-3 w-3" />
                      Solved by you
                    </span>
                  )}
                  <div className={`cz-pop flex flex-wrap items-center gap-1.5 ${passed ? "pr-24" : ""}`}>
                    <span className="cz-sev" style={{ "--sev": sev.color } as React.CSSProperties}>
                      {sev.label}
                    </span>
                    <Badge tone="neutral">
                      {isAttack ? "Attack the bug" : "Fix the bug"}
                    </Badge>
                    {!passed && <span className="cz-bounty-status">Open</span>}
                  </div>
                  <Link href={`/challenges/${m.slug}`} className="cz-pop-lg mt-3 block">
                    <h3 className="cz-ctile-title">{m.title}</h3>
                  </Link>
                  <p className="cz-pop mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                    {m.description}
                  </p>
                  <dl className="cz-bounty-meta cz-pop mt-3">
                    <dt>Target</dt>
                    <dd>{ECOSYSTEM_NAMES.get(m.ecosystem) ?? m.ecosystem} contract</dd>
                    <dt>Class</dt>
                    <dd>{track?.title ?? "Other"}</dd>
                  </dl>
                  <div className="cz-reward cz-pop mb-4 mt-3">
                    <div>
                      <span className="cz-reward-label">Bounty</span>
                      <span className="cz-reward-value">
                        {m.scoring.max_points}
                        <small>points max</small>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {getDifficultyMeta(m.difficulty).label} level
                    </span>
                  </div>
                  <div className="cz-ctile-foot cz-pop">
                    <div className="flex items-center gap-2">
                      <Link href={`/challenges/${m.slug}`} className="cz-mini cz-mini-ghost">
                        <BookOpen className="h-3 w-3" />
                        Read brief
                      </Link>
                      <button
                        type="button"
                        onClick={() => scrollToReport(m.slug)}
                        className="cz-mini cz-mini-ghost"
                      >
                        File report
                      </button>
                    </div>
                    <Link href={`/workspace/${m.slug}`} className="cz-mini cz-mini-solid">
                      <Code2 className="h-3 w-3" />
                      {passed ? "Hunt again" : "Start hunt"}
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
            <Bug className="h-4 w-4 text-zinc-500" />
            Practice programs: read a full bounty brief
          </h2>
          <p className="cz-section-lead">
            Real projects publish a brief that says what you may test (in scope), what does not
            count (out of scope) and what they expect from you. These three are made-up projects
            written the same way, so you can practise the whole hunt. They pay the mission&apos;s
            points, never money.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SIMULATED_BOUNTY_PROGRAMS.map((prog) => {
            const mission = missionBySlug.get(prog.missionSlug);
            const sev = mission ? severityForDifficulty(mission.difficulty) : null;
            return (
              <Card
                key={prog.id}
                className="cz-ctile"
                style={{ "--tier": sev?.color ?? "#fbbf24" } as React.CSSProperties}
              >
                <span className="cz-ctile-rail" aria-hidden />
                <div className="cz-pop flex flex-wrap items-center gap-1.5">
                  <Badge tone="amber">Practice program</Badge>
                  {sev && (
                    <span className="cz-sev" style={{ "--sev": sev.color } as React.CSSProperties}>
                      {sev.label}
                    </span>
                  )}
                </div>
                <h3 className="cz-ctile-title cz-pop-lg mt-3">{prog.name}</h3>
                <dl className="cz-pop mb-4 mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-600">
                  <div>
                    <dt className="inline font-semibold text-zinc-900">In scope: </dt>
                    <dd className="inline">{prog.inScope.join("; ")}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-zinc-900">Out of scope: </dt>
                    <dd className="inline">{prog.outOfScope.join("; ")}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-zinc-900">Your job: </dt>
                    <dd className="inline">{prog.rulesOfEngagement}</dd>
                  </div>
                </dl>
                {mission && (
                  <div className="cz-reward cz-pop -mt-1 mb-4">
                    <div>
                      <span className="cz-reward-label">Bounty</span>
                      <span className="cz-reward-value">
                        {mission.scoring.max_points}
                        <small>points max</small>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {ECOSYSTEM_NAMES.get(prog.ecosystem) ?? prog.ecosystem}
                    </span>
                  </div>
                )}
                <div className="cz-ctile-foot cz-pop">
                  <button
                    type="button"
                    onClick={() => scrollToReport(prog.missionSlug)}
                    className="cz-mini cz-mini-ghost"
                  >
                    File report
                  </button>
                  <Link href={`/workspace/${prog.missionSlug}`} className="cz-mini cz-mini-solid">
                    <Code2 className="h-3 w-3" />
                    Open sandbox
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-zinc-950">How a security researcher works</h3>
            <ol className="cz-flow">
              {VULNERABILITY_WORKFLOW_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>
          <Card className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-zinc-950">Real bug bounty sites</h3>
            <p className="text-xs text-zinc-600">
              When you are ready for real programs, these are the places that list them. Those
              are run by other organisations, with their own rules and rewards.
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

      <section id="audit-finding-form" className="grid scroll-mt-24 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 p-6">
          <h2 className="cz-section-title">
            <FileWarning className="h-4 w-4 text-zinc-500" />
            Submit your report
          </h2>
          <p className="cz-section-lead">
            The last step of a hunt. Describe the bug the way a professional would: what is
            wrong, how an attacker uses it, and how to fix it. You need to be signed in to send
            it. A report is practice and does not add points; the points come from passing the
            mission.
          </p>
          <form onSubmit={handleAuditSubmit} className="mt-4 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Bounty</label>
                <select
                  value={missionSlug}
                  onChange={(e) => setMissionSlug(e.target.value)}
                  className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800"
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
                  className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800"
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
