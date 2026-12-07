"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Crown, Trophy } from "lucide-react";
import { Avatar } from "@/components/avatar";

type Range = "daily" | "weekly" | "monthly" | "yearly" | "overall";

interface Entry {
  username: string;
  displayName: string;
  avatarUrl?: string;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
}

interface Standing {
  rank: number;
  totalPoints: number;
  challengesCompleted: number;
  totalDevelopers: number;
}

interface BoardResponse {
  leaderboard: Entry[];
}

interface MeResponse {
  me: { username: string; standings: Record<Range, Standing> } | null;
}

async function fetchBoard(range: Range): Promise<BoardResponse> {
  const res = await fetch(`/api/v1/leaderboards?category=${range}`);
  if (!res.ok) throw new Error("Leaderboard request failed");
  return res.json();
}

const RANGES: Array<{ id: Range; label: string; empty: string }> = [
  { id: "daily", label: "Today", empty: "in the last 24 hours" },
  { id: "weekly", label: "This week", empty: "in the last 7 days" },
  { id: "monthly", label: "This month", empty: "in the last 30 days" },
  { id: "yearly", label: "This year", empty: "in the last 12 months" },
  { id: "overall", label: "All time", empty: "yet" },
];

/** Podium order on screen is 2nd, 1st, 3rd, so the winner stands in the middle. */
const PODIUM_SLOTS = [
  { place: 2, height: "h-24", tone: "from-zinc-300/30 to-zinc-500/5", ring: "ring-zinc-300/60" },
  { place: 1, height: "h-32", tone: "from-amber-300/40 to-amber-500/5", ring: "ring-amber-300/80" },
  { place: 3, height: "h-20", tone: "from-orange-400/30 to-orange-600/5", ring: "ring-orange-400/60" },
];

export function LeaderboardBoard() {
  const [range, setRange] = useState<Range>("weekly");
  const active = RANGES.find((r) => r.id === range)!;

  const queryClient = useQueryClient();
  // Load every range up front, so choosing one shows it at once instead of after a request.
  useEffect(() => {
    for (const r of RANGES) {
      void queryClient.prefetchQuery({ queryKey: ["leaderboard", r.id], queryFn: () => fetchBoard(r.id) });
    }
  }, [queryClient]);

  const { data, isLoading, isError } = useQuery<BoardResponse>({
    queryKey: ["leaderboard", range],
    queryFn: () => fetchBoard(range),
    // Keep the previous range on screen for the instant before the next one is ready.
    placeholderData: (previous) => previous,
  });
  // A quiet day should not look like an empty platform: fall back to the all-time board.
  const windowEmpty = Boolean(data) && data!.leaderboard.length === 0 && range !== "overall";
  const { data: allTime } = useQuery<BoardResponse>({
    queryKey: ["leaderboard", "overall"],
    queryFn: () => fetchBoard("overall"),
    enabled: windowEmpty,
  });
  // One request covers the viewer's place in every range.
  const { data: meData } = useQuery<MeResponse>({
    queryKey: ["leaderboard-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/leaderboards/me");
      if (!res.ok) return { me: null };
      return res.json();
    },
  });

  const showingFallback = windowEmpty && (allTime?.leaderboard.length ?? 0) > 0;
  const entries = showingFallback ? allTime!.leaderboard : (data?.leaderboard ?? []);
  const me = meData?.me?.standings[range] ?? null;
  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div>
      <div
        role="tablist"
        aria-label="Time range"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1"
      >
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className={`cz-focus cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition ${
              range === r.id
                ? "bg-white text-zinc-950 shadow-[0_8px_30px_-10px_rgba(34,211,238,0.8)]"
                : "text-zinc-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 lg:order-1">
      {showingFallback ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-300">
          Nobody has scored {active.empty} yet. Showing the all-time standings instead.
        </p>
      ) : null}
      {isLoading ? (
        <p className="mt-10 text-sm text-zinc-400">Loading standings…</p>
      ) : isError ? (
        <p className="mt-10 text-sm text-rose-300">
          The standings could not be loaded. Refresh the page to try again.
        </p>
      ) : entries.length === 0 ? (
        <div className="cz-card px-6 py-14 text-center">
          <Trophy className="mx-auto h-8 w-8 text-cyan-300" />
          <h2 className="mt-4 text-lg font-semibold text-white">No verified passes {active.empty}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Pass a challenge and submit it to take the first place on this board.
          </p>
          <Link href="/challenges" className="cz-btn cz-btn-primary mt-6">
            Solve a challenge
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          <ol className="cz-podium mt-14 grid grid-cols-3 items-end gap-3 sm:gap-6">
            {PODIUM_SLOTS.map((slot) => {
              const entry = podium[slot.place - 1];
              if (!entry) return <li key={slot.place} aria-hidden />;
              return (
                <li key={entry.username} className="cz-podium-step min-w-0 text-center">
                  <Link href={`/u/${entry.username}`} className="cz-focus group block rounded-2xl">
                    <span className="relative mx-auto block w-fit">
                      {slot.place === 1 ? (
                        <Crown className="absolute -top-6 left-1/2 h-5 w-5 -translate-x-1/2 text-amber-300" />
                      ) : null}
                      <Avatar
                        username={entry.username}
                        displayName={entry.displayName}
                        avatarUrl={entry.avatarUrl}
                        className={`h-14 w-14 text-lg ring-2 sm:h-16 sm:w-16 ${slot.ring}`}
                      />
                    </span>
                    <span className="mt-3 block truncate text-sm font-semibold text-white group-hover:text-cyan-300">
                      {entry.displayName}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-zinc-400">
                      @{entry.username}
                    </span>
                    <span
                      className={`cz-podium-block mt-3 flex ${slot.height} flex-col items-center justify-center rounded-t-2xl border border-b-0 border-white/15 bg-gradient-to-b ${slot.tone}`}
                    >
                      <span className="font-mono text-2xl font-semibold text-white">
                        #{slot.place}
                      </span>
                      <span className="font-mono text-xs text-zinc-200">
                        {entry.totalPoints.toLocaleString("en-US")} pts
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>

          {rest.length > 0 ? (
            <ol start={4} className="mt-6 divide-y divide-white/[0.07] border-y border-white/10">
              {rest.map((entry, i) => (
                <li key={entry.username}>
                  <Link
                    href={`/u/${entry.username}`}
                    className="cz-focus cz-row flex items-center gap-4 px-2 py-3 sm:px-4"
                  >
                    <span className="w-8 shrink-0 font-mono text-sm text-zinc-500">#{i + 4}</span>
                    <Avatar
                      username={entry.username}
                      displayName={entry.displayName}
                      avatarUrl={entry.avatarUrl}
                      className="h-9 w-9 text-xs"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">
                        {entry.displayName}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-zinc-400">
                        @{entry.username}
                      </span>
                    </span>
                    <span className="hidden font-mono text-xs text-zinc-400 sm:block">
                      {entry.challengesCompleted} solved
                    </span>
                    <span className="w-24 shrink-0 text-right font-mono text-sm font-semibold text-white">
                      {entry.totalPoints.toLocaleString("en-US")} pts
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : null}
        </>
      )}
        </div>

        <aside className="lg:order-2">
          <div className="cz-card p-6 lg:sticky lg:top-20">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
              Your standing · {active.label}
            </h2>
            {me ? (
              <>
                <p className="mt-4 font-mono text-5xl font-semibold text-white">
                  #{me.rank.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  of {me.totalDevelopers.toLocaleString("en-IN")} developers
                </p>
                <dl className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.05] p-3">
                    <dd className="font-mono text-xl font-semibold text-white">
                      {me.totalPoints.toLocaleString("en-IN")}
                    </dd>
                    <dt className="mt-0.5 text-xs text-zinc-400">Verified points</dt>
                  </div>
                  <div className="rounded-xl bg-white/[0.05] p-3">
                    <dd className="font-mono text-xl font-semibold text-white">
                      {me.challengesCompleted}
                    </dd>
                    <dt className="mt-0.5 text-xs text-zinc-400">Solved</dt>
                  </div>
                </dl>
                {me.totalPoints === 0 ? (
                  <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                    No points in this range yet. Pass one challenge to move up.
                  </p>
                ) : null}
                <Link href="/challenges" className="cz-btn cz-btn-primary mt-5 w-full">
                  Solve a challenge
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                  Sign in to see your rank and your verified points here.
                </p>
                <Link href="/auth" className="cz-btn cz-btn-primary mt-5 w-full">
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
            <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-zinc-400">
              This is the platform-wide ranking. Each contest keeps its own separate ranking
              on the{" "}
              <Link href="/competitions" className="text-cyan-300 hover:text-white">
                Competitions
              </Link>{" "}
              page.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
