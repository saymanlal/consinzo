"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Lock, MapPin, Medal, Plus, ShieldCheck, Trophy, Users } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";
import {
  computeEventPhase,
  evaluateRegistrationGate,
  eventKindLabel,
  formatInZone,
  formatMoney,
  humanize,
  summarizePrizes,
  type EventDetails,
  type EventPhase,
} from "@/lib/organizer/event-model";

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
  timezone?: string;
  organizationName?: string;
  event?: EventDetails;
}

const PHASE_BADGE: Record<EventPhase, { label: string; tone: "neutral" | "blue" | "green" | "amber" | "red" }> = {
  draft: { label: "draft", tone: "neutral" },
  scheduled: { label: "upcoming", tone: "amber" },
  registration_open: { label: "registration open", tone: "blue" },
  registration_closed: { label: "registration closed", tone: "amber" },
  live: { label: "active", tone: "green" },
  ended: { label: "ended", tone: "neutral" },
  paused: { label: "paused", tone: "amber" },
  cancelled: { label: "cancelled", tone: "red" },
  archived: { label: "archived", tone: "neutral" },
};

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
    setMsg(json?.message ?? "Registered for competition.");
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
              const nowIso = new Date().toISOString();
              const { label: statusLabel, tone: statusTone } = PHASE_BADGE[computeEventPhase(c, nowIso)];
              const isSelected = selectedSlug === c.slug;
              const zone = c.timezone ?? "UTC";
              const gate = evaluateRegistrationGate(c, c.participantCount, nowIso);
              const prizePool = c.event ? summarizePrizes(c.event.prizes) : null;
              const venue = c.event && c.event.format !== "online"
                ? [c.event.venue.name, c.event.venue.city, c.event.venue.country].filter(Boolean).join(", ")
                : "";
              return (
              <Card
                key={c.slug}
                className={`p-5 space-y-4 ${isSelected ? "border-blue-600 ring-1 ring-blue-600/20" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone}>{statusLabel}</Badge>
                    <Badge tone="blue">{eventKindLabel(c.event?.kind)}</Badge>
                    <Badge tone="neutral">{humanize(c.event?.format ?? "online")}</Badge>
                    <Badge tone="neutral">{c.contestType}</Badge>
                    {c.visibility === "private" && <Badge tone="neutral">private</Badge>}
                    <Badge tone="green">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      Anti-Plagiarism ≥{c.fairPlay?.similarityThreshold ?? 78}%
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                    <Users className="h-3.5 w-3.5" />
                    {c.participantCount}
                    {c.event?.capacity !== undefined ? ` / ${c.event.capacity}` : ""} registered
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-zinc-950">{c.title}</h3>
                  <p className="mt-1 text-xs text-zinc-600">{c.description}</p>
                  {(venue || (prizePool && prizePool.pool > 0) || c.organizationName) && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-700">
                      {c.organizationName && <span>By {c.organizationName}</span>}
                      {venue && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                          {venue}
                        </span>
                      )}
                      {prizePool && prizePool.pool > 0 && (
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-950">
                          <Trophy className="h-3.5 w-3.5 text-amber-600" />
                          {formatMoney(prizePool.pool, prizePool.currency)} in prizes
                        </span>
                      )}
                    </div>
                  )}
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
                    {formatInZone(c.startsAt, zone)} — {formatInZone(c.endsAt, zone)} ({zone.replace(/_/g, " ")})
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedSlug(c.slug)}
                    >
                      Details &amp; Standings
                    </Button>
                    <Button
                      size="sm"
                      disabled={gate.outcome === "rejected"}
                      title={gate.outcome === "rejected" ? gate.reason : undefined}
                      onClick={() => register(c.slug)}
                    >
                      {gate.outcome === "rejected"
                        ? gate.code === "REGISTRATION_NOT_OPEN"
                          ? "Opens soon"
                          : gate.code === "REGISTRATION_INVITE_ONLY"
                            ? "Invite only"
                            : "Closed"
                        : gate.outcome === "waitlisted"
                          ? "Join waitlist"
                          : gate.outcome === "pending"
                            ? "Request to join"
                            : "Register"}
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

              <EventFacts contest={detailsData.contest} />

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

/** Venue, key dates, agenda and prizes for the selected event. Renders nothing it has no data for. */
function EventFacts({ contest }: { contest: Contest }) {
  const event = contest.event;
  if (!event) return null;
  const zone = contest.timezone ?? "UTC";
  const prizes = summarizePrizes(event.prizes);
  const dates: Array<[string, string | undefined]> = [
    ["Registration opens", event.schedule.registrationOpensAt],
    ["Registration closes", event.schedule.registrationClosesAt],
    ["Check-in opens", event.schedule.checkInOpensAt],
    ["Starts", contest.startsAt],
    ["Ends", contest.endsAt],
    ["Results", event.schedule.resultsAt],
  ];
  const venueLines = [
    [event.venue.name, event.venue.room].filter(Boolean).join(", "),
    [event.venue.addressLine, event.venue.city, event.venue.region, event.venue.country].filter(Boolean).join(", "),
  ].filter(Boolean);
  const showVenue = event.format !== "online" && venueLines.length > 0;
  const winners = event.prizes.awards;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">When and where</h4>
        <dl className="space-y-1 text-xs">
          {dates
            .filter(([, at]) => at)
            .map(([label, at]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-zinc-600">{label}</dt>
                <dd className="text-right font-mono text-zinc-900">{formatInZone(at, zone)}</dd>
              </div>
            ))}
        </dl>
        {showVenue && (
          <div className="rounded border border-zinc-200 p-2.5 text-xs text-zinc-700">
            {venueLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
            {event.venue.arrivalNotes && <p className="mt-1.5 text-zinc-600">{event.venue.arrivalNotes}</p>}
            {event.venue.mapUrl && (
              <a href={event.venue.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block font-semibold text-blue-700 hover:underline">
                Open map
              </a>
            )}
          </div>
        )}
        {event.format !== "offline" && event.venue.onlineUrl && (
          <a href={event.venue.onlineUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-blue-700 hover:underline">
            Join online
          </a>
        )}
        {event.schedule.agenda.length > 0 && (
          <ol className="space-y-1 text-xs">
            {event.schedule.agenda.map((item) => (
              <li key={item.id} className="flex gap-3">
                <span className="w-28 shrink-0 font-mono text-zinc-600">
                  {formatInZone(item.startsAt, zone, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="text-zinc-900">
                  {item.title}
                  {item.location && <span className="text-zinc-600"> · {item.location}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Prizes{prizes.pool > 0 ? ` · ${formatMoney(prizes.pool, prizes.currency)}` : ""}
        </h4>
        {event.prizes.tiers.length === 0 ? (
          <p className="text-xs text-zinc-500">No prizes have been announced for this event.</p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {event.prizes.tiers.map((tier) => (
              <li key={tier.id} className="flex items-start justify-between gap-3 rounded border border-zinc-200 px-2.5 py-2">
                <span className="min-w-0">
                  <span className="font-semibold text-zinc-900">{tier.label}</span>
                  {tier.winners > 1 && <span className="text-zinc-600"> × {tier.winners}</span>}
                  {tier.description && <span className="block text-zinc-600">{tier.description}</span>}
                  {winners
                    .filter((w) => w.tierId === tier.id)
                    .map((w) => (
                      <span key={w.id} className="block text-emerald-600">
                        Won by {w.recipientLabel}
                      </span>
                    ))}
                </span>
                <span className="shrink-0 font-mono font-semibold text-zinc-950">
                  {tier.amount > 0 ? formatMoney(tier.amount, prizes.currency) : humanize(tier.kind)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {event.prizes.description && <p className="text-xs text-zinc-600">{event.prizes.description}</p>}
        {event.entryFee ? (
          <p className="text-xs text-zinc-700">Entry fee: {formatMoney(event.entryFee, prizes.currency)} per attendee.</p>
        ) : null}
      </div>
    </div>
  );
}
