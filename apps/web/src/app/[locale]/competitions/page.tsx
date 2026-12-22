"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Lock, Medal, Plus, ShieldCheck, Trophy, Users } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface FairPlayMeta {
  plagiarismCheckEnabled: boolean;
  similarityThreshold: number;
  lockSolutionsDuringContest: boolean;
  blockCopyPaste?: boolean;
  freezeMinutesBeforeEnd?: number;
}

interface Contest {
  slug: string;
  title: string;
  description: string;
  contestType: string;
  visibility: string;
  status?: string;
  scoringMethod?: "points" | "icpc-penalty";
  minTeamSize?: number;
  maxTeamSize?: number;
  rules?: string;
  fairPlay?: FairPlayMeta;
  startsAt: string;
  endsAt: string;
  challengeSlugs: string[];
  participantCount: number;
}

interface ContestDetails {
  contest: Contest;
  plagiarismAlertCount?: number;
  teams: Array<{
    id: string;
    name: string;
    teamScore?: number;
    members: Array<{ username: string; displayName: string }>;
  }>;
  standings: Array<{
    username: string;
    displayName: string;
    totalScore: number;
    solvedCount?: number;
    penaltyMinutes?: number;
    disqualified?: boolean;
    lastAcceptedAt: string;
  }>;
}

export default function CompetitionsPage() {
  const queryClient = useQueryClient();
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [teamName, setTeamName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { data: contestsData } = useQuery<{ contests: Contest[] }>({
    queryKey: ["contests"],
    queryFn: async () => (await fetch("/api/v1/contests")).json(),
  });

  const { data: detailsData } = useQuery<ContestDetails | null>({
    queryKey: ["contest-details", selectedSlug],
    queryFn: async () => {
      if (!selectedSlug) return null;
      const res = await fetch(`/api/v1/contests/${selectedSlug}/teams`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: Boolean(selectedSlug),
  });

  async function register(slug: string) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/v1/contests/${slug}/register`, { method: "POST" });
    const json = await res.json();
    if (!res.ok) {
      setErr(json?.error?.message ?? "Sign in required to register.");
      return;
    }
    setMsg("Registered for competition.");
    await queryClient.invalidateQueries({ queryKey: ["contests"] });
    await queryClient.invalidateQueries({ queryKey: ["contest-details", slug] });
  }

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlug || !teamName.trim()) return;
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/v1/contests/${selectedSlug}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", name: teamName.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json?.error?.message ?? "Failed to create team (sign in required).");
      return;
    }
    setTeamName("");
    setMsg(`Created team "${json.team.name}".`);
    await queryClient.invalidateQueries({ queryKey: ["contest-details", selectedSlug] });
    await queryClient.invalidateQueries({ queryKey: ["contests"] });
  }

  async function joinTeam(teamId: string) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/v1/contests/${selectedSlug}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", teamId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json?.error?.message ?? "Failed to join team (sign in required).");
      return;
    }
    setMsg(`Joined team "${json.team.name}".`);
    await queryClient.invalidateQueries({ queryKey: ["contest-details", selectedSlug] });
    await queryClient.invalidateQueries({ queryKey: ["contests"] });
  }

  const contests = contestsData?.contests ?? [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-8">
      <div className="border-b border-zinc-200 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
            <Trophy className="h-4 w-4 text-amber-600" />
            Competitions &amp; Teams
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
            Competitions
          </h1>
          <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
            Timed contests, solo or with a team. Every score is checked on the server.
          </p>
        </div>
        <Link
          href="/organizer/login"
          className="rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
        >
          Organizer Portal
        </Link>
      </div>

      {err && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-zinc-950">Scheduled contests</h2>
            {contestsData && contests.length === 0 && (
              <Card className="px-6 py-12 text-center">
                <Trophy className="mx-auto h-7 w-7 text-amber-500" />
                <h3 className="mt-3 text-base font-semibold text-zinc-950">
                  No contests are scheduled right now
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-600">
                  New contests appear here as soon as an organizer publishes one. Until then,
                  every challenge you pass still counts on the leaderboard.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Link href="/challenges" className="cz-mini cz-mini-solid">
                    Practise on SolveDeck
                  </Link>
                  <Link href="/leaderboard" className="cz-mini cz-mini-ghost">
                    View leaderboard
                  </Link>
                </div>
              </Card>
            )}
            {contests.map((c) => {
              const nowMs = Date.now();
              const isUpcoming = nowMs < new Date(c.startsAt).getTime();
              const isEnded = nowMs > new Date(c.endsAt).getTime();
              const statusTone = isEnded ? "neutral" : isUpcoming ? "amber" : "green";
              const statusLabel = isEnded ? "ended" : isUpcoming ? "upcoming" : "active";
              const isSelected = selectedSlug === c.slug;
              return (
              <Card
                key={c.slug}
                className={`p-5 space-y-4 ${isSelected ? "border-blue-600 ring-1 ring-blue-600/20" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone}>{statusLabel}</Badge>
                    <Badge tone="blue">{c.contestType}</Badge>
                    <Badge tone="neutral">{c.visibility}</Badge>
                    <Badge tone="green">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      Anti-Plagiarism ≥{c.fairPlay?.similarityThreshold ?? 78}%
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                    <Users className="h-3.5 w-3.5" />
                    {c.participantCount} registered
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-zinc-950">{c.title}</h3>
                  <p className="mt-1 text-xs text-zinc-600">{c.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-zinc-600">
                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                    {c.scoringMethod === "icpc-penalty" ? "ICPC Penalty Tiebreak" : "Cumulative Points"}
                  </span>
                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                    Max {c.maxTeamSize ?? 4} / team (best-per-challenge)
                  </span>
                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                    Window-isolated scoring
                  </span>
                  {(c.fairPlay?.lockSolutionsDuringContest ?? true) && (
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-2 py-0.5">
                      <Lock className="h-3 w-3" />
                      Solutions locked live
                    </span>
                  )}
                  {(c.fairPlay?.blockCopyPaste ?? true) && (
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-2 py-0.5">
                      Copy/Paste disabled
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {c.challengeSlugs.map((slug) => (
                    <Link
                      key={slug}
                      href={`/workspace/${slug}`}
                      className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-800 hover:bg-zinc-100"
                    >
                      {slug}
                    </Link>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(c.startsAt).toLocaleDateString()} —{" "}
                    {new Date(c.endsAt).toLocaleDateString()}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedSlug(c.slug)}
                    >
                      Teams &amp; Standings
                    </Button>
                    <Button size="sm" onClick={() => register(c.slug)}>
                      Register
                    </Button>
                  </div>
                </div>
              </Card>
              );
            })}
          </div>

          {/* Active Contest Teams & Live Standings */}
          {detailsData && (
            <Card className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950">
                    {detailsData.contest.title} — Teams &amp; Standings
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Fair-play protected: max {detailsData.contest.maxTeamSize ?? 4} per team, one team
                    per entrant, best-per-challenge team scoring, and automated plagiarism screening.
                  </p>
                </div>
                <Badge tone={(detailsData.plagiarismAlertCount ?? 0) > 0 ? "amber" : "green"}>
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  {(detailsData.plagiarismAlertCount ?? 0) > 0
                    ? `${detailsData.plagiarismAlertCount} integrity review(s)`
                    : "Integrity checks clear"}
                </Badge>
              </div>

              {detailsData.contest.rules && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700">
                  <span className="font-semibold text-zinc-900">Fair-Play Rules: </span>
                  {detailsData.contest.rules}
                </div>
              )}

              <form onSubmit={createTeam} className="flex flex-wrap gap-2">
                <Input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="New team name (2-40 chars)..."
                  className="max-w-xs"
                />
                <Button type="submit" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Create Team
                </Button>
              </form>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Registered Teams ({detailsData.teams.length})
                  </h4>
                  {detailsData.teams.length === 0 ? (
                    <p className="text-xs text-zinc-500">No teams formed yet.</p>
                  ) : (
                    detailsData.teams.map((t) => {
                      const cap = detailsData.contest.maxTeamSize ?? 4;
                      const isFull = t.members.length >= cap;
                      return (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded border border-zinc-200 p-2.5 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-zinc-900">{t.name}</span>
                              <span className="font-mono text-[10px] text-zinc-500">
                                {t.members.length}/{cap}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-zinc-500">
                              {t.members.map((m) => `@${m.username}`).join(", ")}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-zinc-900">
                              {t.teamScore ?? 0} pts
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isFull}
                              onClick={() => joinTeam(t.id)}
                            >
                              {isFull ? "Full" : "Join"}
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Contest Leaderboard
                  </h4>
                  {detailsData.standings.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No contest submissions scored yet.
                    </p>
                  ) : (
                    detailsData.standings.map((s, idx) => (
                      <div
                        key={s.username}
                        className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${
                          s.disqualified ? "border-red-200 bg-red-50/50" : "border-zinc-200"
                        }`}
                      >
                        <span className="font-mono flex items-center gap-2">
                          <span>{s.disqualified ? "DQ" : `#${idx + 1}`}</span>
                          <Link href={`/u/${s.username}`} className="hover:underline text-zinc-900">
                            @{s.username}
                          </Link>
                          {s.disqualified && (
                            <Badge tone="red">Disqualified</Badge>
                          )}
                        </span>
                        <span className="font-mono text-right">
                          <span className="font-semibold text-zinc-950">{s.totalScore} pts</span>
                          {detailsData.contest.scoringMethod === "icpc-penalty" && !s.disqualified && (
                            <span className="ml-2 text-[10px] text-zinc-500">
                              {s.solvedCount ?? 0} solved · {s.penaltyMinutes ?? 0}m
                            </span>
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>

        <Card className="h-fit space-y-3 p-5">
          <Medal className="h-5 w-5 text-violet-500" />
          <h2 className="text-sm font-semibold text-zinc-950">Looking for the rankings?</h2>
          <p className="text-xs leading-relaxed text-zinc-600">
            Daily, weekly, monthly and yearly standings now have their own page.
          </p>
          <Link href="/leaderboard" className="cz-mini cz-mini-solid">
            Open leaderboard
          </Link>
        </Card>
      </div>
    </div>
  );
}
