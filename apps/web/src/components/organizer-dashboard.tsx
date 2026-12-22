"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Download,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Badge, Button, Card, Input, Textarea } from "@consinzo/ui";

interface OrganizerContest {
  slug: string;
  title: string;
  description: string;
  contestType: string;
  visibility: string;
  status?: "draft" | "published" | "paused" | "cancelled" | "archived";
  organizationName?: string;
  startsAt: string;
  endsAt: string;
  challengeSlugs: string[];
  participantCount: number;
}

interface OverviewResponse {
  organizer: {
    id: string;
    username: string;
    displayName: string;
    roles: string[];
  };
  contests: OrganizerContest[];
  auditLogs: Array<{
    id: string;
    action: string;
    targetId: string;
    createdAt: string;
  }>;
  availableChallenges: Array<{
    slug: string;
    title: string;
    ecosystem: string;
    difficulty: string;
    maxPoints: number;
  }>;
}

export function OrganizerDashboard() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [contestType, setContestType] = useState<"coding" | "security" | "university" | "sponsored">("coding");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState(() => new Date(Date.now() + 3600_000).toISOString().slice(0, 16));
  const [endsAt, setEndsAt] = useState(() => new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 16));
  const [timezone, setTimezone] = useState("UTC");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [minTeamSize, setMinTeamSize] = useState(1);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [eligibility, setEligibility] = useState("Open to all registered developers");
  const [selectedChallenges, setSelectedChallenges] = useState<string[]>(["first-variable-storage"]);
  const [rules, setRules] = useState("All submissions are evaluated against hidden test suites inside the contest window. Cross-entrant code plagiarism and solution peeking result in disqualification.");
  const [scoringMethod, setScoringMethod] = useState<"points" | "icpc-penalty">("points");
  const [plagiarismCheckEnabled, setPlagiarismCheckEnabled] = useState(true);
  const [similarityThreshold, setSimilarityThreshold] = useState(78);
  const [lockSolutionsDuringContest, setLockSolutionsDuringContest] = useState(true);
  const [blockCopyPaste, setBlockCopyPaste] = useState(true);
  const [integritySlug, setIntegritySlug] = useState("");
  const [scanningIntegrity, setScanningIntegrity] = useState(false);

  const [annSlug, setAnnSlug] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<OverviewResponse>({
    queryKey: ["organizer-overview"],
    queryFn: async () => {
      const res = await fetch("/api/v1/organizer/overview");
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? `HTTP ${res.status}`);
      }
      return res.json();
    },
    retry: false,
  });

  const { data: integrityData, refetch: refetchIntegrity } = useQuery<{
    report: {
      contestSlug: string;
      contestTitle: string;
      flaggedCount: number;
      pendingCount: number;
      confirmedCount: number;
      disqualifiedCount: number;
      clipboardAlertCount: number;
      clipboardAlerts: Array<{
        username: string;
        challengeSlug: string;
        blockedClipboardAttempts: number;
        blockedBulkInsertAttempts: number;
        submittedAt: string;
      }>;
      flags: Array<{
        id: string;
        challengeSlug: string;
        userAUsername: string;
        userBUsername: string;
        similarityPercent: number;
        exactNormalizedMatch: boolean;
        sharedHashes: number;
        severity: "high" | "critical";
        status: "pending_review" | "confirmed_plagiarism" | "dismissed_false_positive";
        reason: string;
        createdAt: string;
      }>;
      disqualifications: Array<{
        userId: string;
        username: string;
        reason: string;
        disqualifiedAt: string;
      }>;
    };
  }>({
    queryKey: ["organizer-integrity", integritySlug],
    queryFn: async () => {
      const res = await fetch(`/api/v1/contests/${integritySlug}/integrity`);
      if (!res.ok) throw new Error("Failed to load integrity report");
      return res.json();
    },
    enabled: Boolean(integritySlug && data),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6">
        <Card className="h-48 animate-pulse bg-zinc-100 p-6" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-red-700 text-sm font-semibold">
            <ShieldAlert className="h-5 w-5" />
            Organizer Authorization Required
          </div>
          <p className="text-xs text-zinc-600">
            {error instanceof Error ? error.message : "You must sign in with an organizer account to access this dashboard."}
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/organizer/login"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Organizer Sign In
            </Link>
            <Link href="/competitions" className="text-xs text-zinc-600 hover:underline">
              Back to Competitions
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  async function createCompetition(status: "draft" | "published") {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch("/api/v1/contests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: slug.trim(),
        title: title.trim(),
        description: description.trim(),
        contestType,
        visibility,
        status,
        organizationName: organizationName.trim() || undefined,
        timezone,
        minTeamSize,
        maxTeamSize,
        eligibility,
        rules,
        scoringMethod,
        fairPlay: {
          plagiarismCheckEnabled,
          similarityThreshold,
          lockSolutionsDuringContest,
          blockCopyPaste,
        },
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        challengeSlugs: selectedChallenges,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json?.error?.message ?? "Failed to create competition.");
      return;
    }
    setFeedback(`Competition "${json.contest.title}" saved as ${status}.`);
    setStep(1);
    setTitle("");
    setSlug("");
    setDescription("");
    await queryClient.invalidateQueries({ queryKey: ["organizer-overview"] });
  }

  async function updateStatus(
    contestSlug: string,
    status: "draft" | "published" | "paused" | "cancelled" | "archived"
  ) {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch(`/api/v1/contests/${contestSlug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json?.error?.message ?? "Failed to update competition status.");
      return;
    }
    setFeedback(`Updated "${contestSlug}" status to ${status}.`);
    await queryClient.invalidateQueries({ queryKey: ["organizer-overview"] });
  }

  async function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annSlug) return;
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch(`/api/v1/contests/${annSlug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcement: { title: annTitle, body: annBody } }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json?.error?.message ?? "Failed to post announcement.");
      return;
    }
    setFeedback(`Announcement posted to ${annSlug}.`);
    setAnnTitle("");
    setAnnBody("");
    await queryClient.invalidateQueries({ queryKey: ["organizer-overview"] });
  }

  async function runIntegrityScan() {
    if (!integritySlug) return;
    setFeedback(null);
    setErrorMsg(null);
    setScanningIntegrity(true);
    try {
      const res = await fetch(`/api/v1/contests/${integritySlug}/integrity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Failed to run plagiarism scan.");
        return;
      }
      setFeedback(`Integrity scan completed: ${json.report.flaggedCount} flagged pair(s) found.`);
      await refetchIntegrity();
    } finally {
      setScanningIntegrity(false);
    }
  }

  async function moderateFlag(
    flagId: string,
    decision: "confirmed_plagiarism" | "dismissed_false_positive",
    disqualifyTarget: "later_submitter" | "both" | "none" = "later_submitter"
  ) {
    if (!integritySlug) return;
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch(`/api/v1/contests/${integritySlug}/integrity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review", flagId, decision, disqualifyTarget }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json?.error?.message ?? "Failed to update plagiarism review.");
      return;
    }
    setFeedback(
      decision === "confirmed_plagiarism"
        ? "Confirmed plagiarism and updated participant standings."
        : "Flag dismissed as false positive."
    );
    await refetchIntegrity();
    await queryClient.invalidateQueries({ queryKey: ["contest-details", integritySlug] });
  }

  function exportContestsJson() {
    const blob = new Blob([JSON.stringify(data?.contests ?? [], null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "consinzo-organizer-contests.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-blue-700">
            <Trophy className="h-4 w-4" />
            Organizer Dashboard
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
            Competition Management &amp; Creation Wizard
          </h1>
          <p className="mt-1 text-xs text-zinc-600">
            Signed in as <span className="font-mono font-semibold">{data.organizer.displayName}</span>{" "}
            ({data.organizer.roles.join(", ")})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" onClick={exportContestsJson} variant="secondary">
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export Data
          </Button>
          <Link
            href="/competitions"
            className="rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            View Participant Hub
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Multi-step Competition Creation Wizard */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <Plus className="h-4 w-4 text-blue-700" />
            Create Competition (Step {step} of 6)
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            {["1. Basics", "2. Schedule", "3. Teams", "4. Challenges", "5. Rules", "6. Publish"].map(
              (label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx + 1)}
                  className={`rounded px-2.5 py-1 cursor-pointer ${
                    step === idx + 1
                      ? "bg-slate-900 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  }`}
                >
                  {label}
                </button>
              )
            )}
          </div>
        </div>

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Competition Name</label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slug) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }
                }}
                placeholder="EVM Security Sprint #02"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">URL Slug</label>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="evm-security-sprint-02"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Organization Name</label>
              <Input
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Consinzo Security Guild"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Category</label>
              <select
                value={contestType}
                onChange={(e) => setContestType(e.target.value as typeof contestType)}
                className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs"
              >
                <option value="coding">Coding</option>
                <option value="security">Security</option>
                <option value="university">University</option>
                <option value="sponsored">Sponsored</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-zinc-700 mb-1">Description</label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the competition goals and target audience..."
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Start Time</label>
              <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">End Time</label>
              <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Timezone</label>
              <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="UTC" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs"
              >
                <option value="public">Public</option>
                <option value="private">Private (Invite Only)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Min Team Size</label>
              <Input
                type="number"
                min={1}
                max={10}
                value={minTeamSize}
                onChange={(e) => setMinTeamSize(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Max Team Size</label>
              <Input
                type="number"
                min={1}
                max={20}
                value={maxTeamSize}
                onChange={(e) => setMaxTeamSize(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Eligibility</label>
              <Input value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 text-xs">
            <div className="font-medium text-zinc-700">
              Select Challenges ({selectedChallenges.length} selected)
            </div>
            <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3 border border-zinc-200 rounded p-3">
              {data.availableChallenges.slice(0, 36).map((ch) => {
                const checked = selectedChallenges.includes(ch.slug);
                return (
                  <label
                    key={ch.slug}
                    className="flex items-center gap-2 rounded border border-zinc-100 p-2 cursor-pointer hover:bg-zinc-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedChallenges((prev) =>
                          checked ? prev.filter((s) => s !== ch.slug) : [...prev, ch.slug]
                        )
                      }
                    />
                    <span className="truncate font-mono text-[11px]">
                      {ch.slug} ({ch.maxPoints}pt)
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Scoring Method</label>
              <select
                value={scoringMethod}
                onChange={(e) => setScoringMethod(e.target.value as typeof scoringMethod)}
                className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs"
              >
                <option value="points">Cumulative Points</option>
                <option value="icpc-penalty">ICPC Time-Penalty Tiebreak</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Plagiarism Similarity Threshold ({similarityThreshold}%)
              </label>
              <Input
                type="number"
                min={50}
                max={99}
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
              />
            </div>
            <label className="flex items-center gap-2 rounded border border-zinc-200 px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={plagiarismCheckEnabled}
                onChange={(e) => setPlagiarismCheckEnabled(e.target.checked)}
              />
              <span>Enable automated Winnowing anti-plagiarism scanning</span>
            </label>
            <label className="flex items-center gap-2 rounded border border-zinc-200 px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={lockSolutionsDuringContest}
                onChange={(e) => setLockSolutionsDuringContest(e.target.checked)}
              />
              <span>Lock reference solutions for registered competitors during contest</span>
            </label>
            <label className="flex items-center gap-2 rounded border border-zinc-200 px-3 py-2 cursor-pointer sm:col-span-2">
              <input
                type="checkbox"
                checked={blockCopyPaste}
                onChange={(e) => setBlockCopyPaste(e.target.checked)}
              />
              <span>
                Disable copy, cut, paste, drag-drop &amp; bulk-paste in IDE during active contest
              </span>
            </label>
            <div className="sm:col-span-2">
              <label className="block font-medium text-zinc-700 mb-1">
                Rules, Accessibility &amp; Code of Conduct
              </label>
              <Textarea rows={3} value={rules} onChange={(e) => setRules(e.target.value)} />
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3 text-xs">
            <div className="rounded border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
              <div className="font-semibold text-zinc-950">{title || "(Untitled)"}</div>
              <div className="font-mono text-zinc-500">
                /{slug || "missing-slug"} · {contestType} · {visibility} · {selectedChallenges.length}{" "}
                challenges
              </div>
              <p className="text-zinc-700">{description || "No description provided."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => createCompetition("draft")}>
                Save as Draft
              </Button>
              <Button type="button" onClick={() => createCompetition("published")}>
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Publish Competition
              </Button>
            </div>
          </div>
        )}

        <div className="flex justify-between border-t border-zinc-100 pt-3">
          <Button
            type="button"
            variant="secondary"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            Previous
          </Button>
          {step < 6 && (
            <Button type="button" onClick={() => setStep((s) => Math.min(6, s + 1))}>
              Next Step
            </Button>
          )}
        </div>
      </Card>

      {/* Managed Competitions & Announcements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950">
            Managed Competitions ({data.contests.length})
          </h2>
          {data.contests.length === 0 ? (
            <p className="text-xs text-zinc-500">No competitions created yet.</p>
          ) : (
            <div className="space-y-3">
              {data.contests.map((c) => (
                <div key={c.slug} className="rounded border border-zinc-200 p-4 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-zinc-950 text-sm">{c.title}</span>
                      <span className="ml-2 font-mono text-[11px] text-zinc-500">
                        {c.participantCount} participants
                      </span>
                    </div>
                    <Badge tone={c.status === "paused" || c.status === "cancelled" ? "amber" : "green"}>
                      {c.status ?? "published"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(["published", "paused", "archived", "cancelled"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateStatus(c.slug, st)}
                        className="rounded border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        Set {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setIntegritySlug(c.slug)}
                      className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
                    >
                      Inspect Integrity
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Anti-Plagiarism & Fair-Play Review Center */}
          <div className="border-t border-zinc-200 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Anti-Plagiarism &amp; Fair-Play Review
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={integritySlug}
                  onChange={(e) => setIntegritySlug(e.target.value)}
                  className="h-8 rounded border border-zinc-300 bg-white px-2.5 text-xs"
                >
                  <option value="">Select contest to audit...</option>
                  {data.contests.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>
                {integritySlug && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={scanningIntegrity}
                    onClick={runIntegrityScan}
                  >
                    <RefreshCw className={`mr-1 h-3 w-3 ${scanningIntegrity ? "animate-spin" : ""}`} />
                    Run Scan
                  </Button>
                )}
              </div>
            </div>

            {integrityData?.report && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded border border-zinc-200 bg-zinc-50 p-2.5">
                    <div className="text-zinc-500">Flagged Pairs</div>
                    <div className="font-mono font-semibold text-zinc-950">
                      {integrityData.report.flaggedCount}
                    </div>
                  </div>
                  <div className="rounded border border-zinc-200 bg-zinc-50 p-2.5">
                    <div className="text-zinc-500">Pending Review</div>
                    <div className="font-mono font-semibold text-amber-700">
                      {integrityData.report.pendingCount}
                    </div>
                  </div>
                  <div className="rounded border border-zinc-200 bg-zinc-50 p-2.5">
                    <div className="text-zinc-500">Confirmed</div>
                    <div className="font-mono font-semibold text-red-700">
                      {integrityData.report.confirmedCount}
                    </div>
                  </div>
                  <div className="rounded border border-zinc-200 bg-zinc-50 p-2.5">
                    <div className="text-zinc-500">Disqualified</div>
                    <div className="font-mono font-semibold text-red-700">
                      {integrityData.report.disqualifiedCount}
                    </div>
                  </div>
                </div>

                {integrityData.report.clipboardAlertCount > 0 && (
                  <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs space-y-1.5">
                    <div className="font-semibold text-amber-950">
                      Blocked Copy/Paste Telemetry Alerts ({integrityData.report.clipboardAlertCount})
                    </div>
                    {integrityData.report.clipboardAlerts.map((alert, i) => (
                      <div key={`${alert.username}-${i}`} className="font-mono text-[11px] text-amber-900">
                        @{alert.username} · {alert.challengeSlug} — {alert.blockedClipboardAttempts}{" "}
                        clipboard block(s), {alert.blockedBulkInsertAttempts} bulk-insert block(s)
                      </div>
                    ))}
                  </div>
                )}

                {integrityData.report.flags.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No suspicious cross-entrant code similarity detected in this competition.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {integrityData.report.flags.map((flag) => (
                      <div
                        key={flag.id}
                        className="rounded border border-zinc-200 p-3 text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-mono font-semibold text-zinc-950">
                            @{flag.userAUsername} ↔ @{flag.userBUsername} · {flag.challengeSlug}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge tone={flag.severity === "critical" ? "red" : "amber"}>
                              {flag.similarityPercent}% match ({flag.severity})
                            </Badge>
                            <Badge
                              tone={
                                flag.status === "confirmed_plagiarism"
                                  ? "red"
                                  : flag.status === "dismissed_false_positive"
                                    ? "neutral"
                                    : "amber"
                              }
                            >
                              {flag.status}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-zinc-600">{flag.reason}</p>
                        {flag.status === "pending_review" && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                moderateFlag(flag.id, "confirmed_plagiarism", "later_submitter")
                              }
                              className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                            >
                              <Ban className="h-3 w-3" />
                              Disqualify Copycat (@{flag.userBUsername})
                            </button>
                            <button
                              type="button"
                              onClick={() => moderateFlag(flag.id, "confirmed_plagiarism", "both")}
                              className="rounded border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              Disqualify Both
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                moderateFlag(flag.id, "dismissed_false_positive", "none")
                              }
                              className="rounded border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                            >
                              Dismiss False Positive
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <Megaphone className="h-4 w-4 text-blue-700" />
            Post Announcement
          </div>
          <form onSubmit={postAnnouncement} className="space-y-3 text-xs">
            <select
              value={annSlug}
              onChange={(e) => setAnnSlug(e.target.value)}
              required
              className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-xs"
            >
              <option value="">Select competition...</option>
              {data.contests.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
            <Input
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title"
            />
            <Textarea
              required
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Schedule update or rule clarification..."
            />
            <Button type="submit" className="w-full">
              Broadcast Announcement
            </Button>
          </form>

          <div className="border-t border-zinc-100 pt-4 space-y-2">
            <div className="text-xs font-semibold text-zinc-950">Recent Audit History</div>
            {data.auditLogs.length === 0 ? (
              <p className="text-[11px] text-zinc-500">No contest audit events yet.</p>
            ) : (
              data.auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="rounded bg-zinc-50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-700">
                  {log.action} · {log.targetId}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
