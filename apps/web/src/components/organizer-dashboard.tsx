"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Download,
  Megaphone,
  Plus,
  ShieldAlert,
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
  const [rules, setRules] = useState("All submissions are evaluated against hidden test suites. Follow responsible disclosure and fair play.");
  const [scoringMethod, setScoringMethod] = useState<"points" | "icpc-penalty">("points");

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
                  </div>
                </div>
              ))}
            </div>
          )}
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
