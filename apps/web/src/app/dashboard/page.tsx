"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, Code2, ExternalLink, Flame, History, Lock, MapPin, Pencil } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { getHandleExtensionMeta } from "@/lib/handle-extensions";

export default function DashboardPage() {
  const [subFilter, setSubFilter] = useState<"all" | "passed" | "failed">("all");
  const { data: meData, isLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

  const { data: subData } = useQuery({
    queryKey: ["my-submissions"],
    queryFn: async () => {
      const res = await fetch("/api/v1/submissions");
      if (!res.ok) return { submissions: [] };
      return res.json();
    },
  });

  if (isLoading) {
    return <div className="mx-auto max-w-5xl p-8 text-xs text-zinc-500">Loading workspace...</div>;
  }

  if (!meData?.user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <Lock className="mx-auto h-8 w-8 text-zinc-400" />
          <h1 className="mt-3 text-lg font-semibold text-zinc-950">Authentication Required</h1>
          <p className="mt-1 text-xs text-zinc-600">
            Sign in to inspect your submission history, unlocked solutions, bookmarks, and verified
            progression.
          </p>
          <Link
            href="/auth"
            className="mt-5 inline-flex rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
          >
            Sign In / Create Account
          </Link>
        </Card>
      </div>
    );
  }

  const user = meData.user;
  const submissions = subData?.submissions ?? [];
  const filteredSubmissions = submissions.filter((s: { passed: boolean }) => {
    if (subFilter === "passed") return s.passed;
    if (subFilter === "failed") return !s.passed;
    return true;
  });
  const unlocks = meData.unlocks ?? [];
  const achievements = meData.achievements ?? [];
  const bookmarks: string[] = meData.bookmarks ?? [];
  const streak = meData.streak ?? { currentDays: 0, longestDays: 0 };

  const extMeta = getHandleExtensionMeta(user.handleExtension);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-6">
        <div className="flex items-center gap-3.5">
          <Avatar
            username={user.username}
            displayName={user.displayName}
            avatarUrl={user.avatarUrl}
            className="h-12 w-12 text-base"
          />
          <div>
            <h1 className="text-2xl font-semibold text-zinc-950">
              Developer Dashboard — {user.displayName}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-500">
              <span>
                @{user.username}
                {extMeta ? (
                  <span className="ml-0.5 font-semibold text-blue-700">{extMeta.ext}</span>
                ) : null}
              </span>
              {user.email ? <span>· {user.email}</span> : null}
              {(user.city || user.country) && (
                <span className="inline-flex items-center gap-1 font-sans text-zinc-600">
                  · <MapPin className="h-3 w-3" />
                  {[user.city, user.country].filter(Boolean).join(", ")}
                </span>
              )}
            </p>
            {user.bio && <p className="mt-1.5 max-w-2xl text-xs text-zinc-600">{user.bio}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/u/${user.username}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Public Portfolio
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/challenges"
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
          >
            <Code2 className="h-4 w-4" />
            Browse Challenges
          </Link>
          <Link
            href="/profile?edit=1"
            aria-label="Edit profile"
            title="Edit profile, handle extension & avatar"
            className="grid h-9 w-9 place-items-center rounded-md border border-zinc-300 bg-white text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <Pencil className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-zinc-500">Verified Score</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950">
            {user.totalPoints}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-zinc-500">Challenges Passed</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950">
            {user.challengesCompleted}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-zinc-500">Security Missions</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950">
            {user.securityMissionsCompleted}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Verified Badges</span>
            {streak.currentDays > 0 && (
              <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-orange-600">
                <Flame className="h-3 w-3" />
                {streak.currentDays}d
              </span>
            )}
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-zinc-950">
            {achievements.length}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <History className="h-4 w-4" />
              Recent Submissions ({filteredSubmissions.length})
            </div>
            <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-[11px]">
              {(["all", "passed", "failed"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSubFilter(f)}
                  className={`rounded px-2.5 py-1 capitalize cursor-pointer ${
                    subFilter === f ? "bg-white font-semibold text-zinc-950 shadow-xs" : "text-zinc-600"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {filteredSubmissions.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No matching submissions yet. Open a challenge in SolveDeck and click &quot;Submit &amp;
                Evaluate&quot;.
              </p>
            ) : (
              filteredSubmissions.slice(0, 10).map((s: {
                id: string;
                challengeSlug: string;
                status: string;
                score: number;
                maxPoints: number;
                passed: boolean;
                createdAt: string;
              }) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2.5 text-xs"
                >
                  <div>
                    <Link
                      href={`/workspace/${s.challengeSlug}`}
                      className="font-mono font-medium text-zinc-950 hover:text-blue-700"
                    >
                      {s.challengeSlug}
                    </Link>
                    <div className="text-[11px] text-zinc-500">
                      {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={s.passed ? "green" : "red"}>{s.status}</Badge>
                    <span className="font-mono font-semibold text-zinc-900">
                      {s.score}/{s.maxPoints}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Bookmark className="h-4 w-4 text-zinc-700" />
              Bookmarked Challenges ({bookmarks.length})
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {bookmarks.length === 0 ? (
                <p className="text-zinc-500">No bookmarks saved.</p>
              ) : (
                bookmarks.map((slug) => (
                  <Link
                    key={slug}
                    href={`/workspace/${slug}`}
                    className="block rounded border border-zinc-200 px-2.5 py-1.5 font-mono text-zinc-800 hover:bg-zinc-50"
                  >
                    {slug}
                  </Link>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-sm font-semibold text-zinc-950">
              Solution Unlocks ({unlocks.filter((u: { solutionUnlocked: boolean }) => u.solutionUnlocked).length})
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Reference solutions unlock strictly after verified test completion.
            </p>
            {unlocks.filter((u: { solutionUnlocked: boolean }) => u.solutionUnlocked).length > 0 && (
              <div className="mt-3 space-y-1.5 text-xs">
                {unlocks
                  .filter((u: { solutionUnlocked: boolean }) => u.solutionUnlocked)
                  .map((u: { challengeSlug: string; bestScore: number }) => (
                    <Link
                      key={u.challengeSlug}
                      href={`/workspace/${u.challengeSlug}`}
                      className="flex items-center justify-between rounded border border-zinc-200 px-2.5 py-1.5 hover:bg-zinc-50"
                    >
                      <span className="font-mono text-zinc-800 truncate">{u.challengeSlug}</span>
                      <span className="font-mono text-[11px] font-semibold text-emerald-700 shrink-0">
                        {u.bestScore} pts
                      </span>
                    </Link>
                  ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <section className="cz-dark rounded-2xl border border-zinc-800 p-6 shadow-xl">
        <BadgeShowcase
          profile={{
            username: user.username,
            displayName: user.displayName,
            totalPoints: user.totalPoints,
            challengesCompleted: user.challengesCompleted,
            securityMissionsCompleted: user.securityMissionsCompleted,
            streakDays: streak.currentDays,
          }}
          earned={achievements}
        />
      </section>
    </div>
  );
}
