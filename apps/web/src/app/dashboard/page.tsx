"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Code2,
  ExternalLink,
  Flame,
  History,
  Image as ImageIcon,
  Lock,
  MapPin,
  Pencil,
  Share2,
  Unlock,
} from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { ShareDialog } from "@/components/share-dialog";
import { getAvatarPreset } from "@/lib/avatars";
import { getHandleExtensionMeta } from "@/lib/handle-extensions";

export default function DashboardPage() {
  const [subFilter, setSubFilter] = useState<"all" | "passed" | "failed">("all");
  const [feedTab, setFeedTab] = useState<"submissions" | "unlocks" | "bookmarks">("submissions");
  const [shareMode, setShareMode] = useState<"post" | "card" | null>(null);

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
  const unlocks = (meData.unlocks ?? []).filter(
    (u: { solutionUnlocked: boolean }) => u.solutionUnlocked
  );
  const achievements = meData.achievements ?? [];
  const bookmarks: string[] = meData.bookmarks ?? [];
  const streak = meData.streak ?? { currentDays: 0, longestDays: 0 };
  const extMeta = getHandleExtensionMeta(user.handleExtension);
  const preset = getAvatarPreset(user.avatarUrl);
  const bannerA = preset ? preset.accent : "#2563eb";
  const bannerB = preset ? preset.secondary : "#7c3aed";

  return (
    <div className="mx-auto min-h-screen max-w-6xl border-x border-zinc-200 bg-white">
      {/* Slim Atmospheric X-Style Top Banner */}
      <div
        className="relative h-24 border-b border-zinc-200 sm:h-28"
        style={{
          backgroundImage: `radial-gradient(circle at 18% 35%, ${bannerA}33, transparent 55%), radial-gradient(circle at 82% 70%, ${bannerB}33, transparent 55%), linear-gradient(135deg, #0f172a 0%, #09090b 100%)`,
        }}
      >
        <Link
          href="/profile?edit=1"
          aria-label="Edit profile"
          title="Edit profile, handle extension & avatar"
          className="absolute right-4 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur transition hover:border-cyan-400 hover:text-cyan-200"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Overlapping Avatar + Clean Identity + Action Pills */}
      <div className="px-4 pb-6 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="relative z-10 -mt-10 w-fit rounded-2xl bg-white p-1 ring-4 ring-white">
            <Avatar
              username={user.username}
              displayName={user.displayName}
              avatarUrl={user.avatarUrl}
              className="h-20 w-20 text-xl"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:pt-3">
            <button
              type="button"
              onClick={() => setShareMode("post")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
            >
              <Share2 className="h-3.5 w-3.5 text-blue-600" />
              Share Profile
            </button>
            <button
              type="button"
              onClick={() => setShareMode("card")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-blue-600/30 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
            >
              <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
              Profile Card
            </button>
            <Link
              href={`/u/${user.username}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Public Portfolio
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href="/challenges"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Code2 className="h-3.5 w-3.5" />
              Browse Challenges
            </Link>
          </div>
        </div>

        <div className="mt-3">
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
            {user.displayName}
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-500">
            <span>
              @{user.username}
              {extMeta ? (
                <span className="font-semibold text-blue-700">{extMeta.ext}</span>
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
          {user.bio && <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-700">{user.bio}</p>}

          {/* Social Reach + Visitor Reaction Summary on Dashboard */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600">
            <span>
              <strong className="font-mono text-zinc-950">
                {meData.social?.followingCount ?? 0}
              </strong>{" "}
              Following
            </span>
            <span>
              <strong className="font-mono text-zinc-950">
                {meData.social?.followersCount ?? 0}
              </strong>{" "}
              Followers
            </span>
            <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-zinc-700">
              <span>❤️ {meData.social?.reactions?.counts?.heart ?? 0}</span>
              <span>·</span>
              <span>🔥 {meData.social?.reactions?.counts?.fire ?? 0}</span>
              <span>·</span>
              <span>🚀 {meData.social?.reactions?.counts?.rocket ?? 0}</span>
              <span>·</span>
              <span>🛡️ {meData.social?.reactions?.counts?.shield ?? 0}</span>
              <span>·</span>
              <span>⚡ {meData.social?.reactions?.counts?.bolt ?? 0}</span>
            </span>
          </div>
        </div>
      </div>

      {shareMode && (
        <ShareDialog
          subject={{
            displayName: user.displayName,
            username: user.username,
            totalPoints: user.totalPoints,
            challengesCompleted: user.challengesCompleted,
            securityMissionsCompleted: user.securityMissionsCompleted,
            badgeCount: achievements.length,
            streakDays: streak.currentDays,
          }}
          initialMode={shareMode}
          onClose={() => setShareMode(null)}
        />
      )}

      {/* Sharp Architectural 4-Column Telemetry Strip (no rounded card bloat) */}
      <div className="grid grid-cols-2 border-y border-zinc-200 divide-x divide-y divide-zinc-200 sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Verified Score
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-950">
            {user.totalPoints.toLocaleString("en-US")}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Challenges Passed
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-950">
            {user.challengesCompleted}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Security Missions
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-950">
            {user.securityMissionsCompleted}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            <span>Verified Badges</span>
            {streak.currentDays > 0 && (
              <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-orange-600">
                <Flame className="h-3 w-3" />
                {streak.currentDays}d
              </span>
            )}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-950">
            {achievements.length}
          </div>
        </div>
      </div>

      {/* X-style Underline Feed Tabs */}
      <div className="flex border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setFeedTab("submissions")}
          className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3 text-xs font-semibold transition ${
            feedTab === "submissions"
              ? "text-zinc-950 after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-blue-700"
              : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Submissions ({submissions.length})
        </button>
        <button
          type="button"
          onClick={() => setFeedTab("unlocks")}
          className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3 text-xs font-semibold transition ${
            feedTab === "unlocks"
              ? "text-zinc-950 after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-blue-700"
              : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <Unlock className="h-3.5 w-3.5" />
          Unlocked Solutions ({unlocks.length})
        </button>
        <button
          type="button"
          onClick={() => setFeedTab("bookmarks")}
          className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3 text-xs font-semibold transition ${
            feedTab === "bookmarks"
              ? "text-zinc-950 after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-blue-700"
              : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Bookmarks ({bookmarks.length})
        </button>
      </div>

      {/* Feed Content Rows */}
      <div className="min-h-[220px]">
        {feedTab === "submissions" && (
          <div>
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-2.5 text-[11px]">
              <span className="font-medium text-zinc-500">
                Showing {filteredSubmissions.slice(0, 12).length} of {filteredSubmissions.length}
              </span>
              <div className="inline-flex gap-1">
                {(["all", "passed", "failed"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSubFilter(f)}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 capitalize ${
                      subFilter === f
                        ? "bg-slate-900 font-semibold text-white"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredSubmissions.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">
                No matching submissions yet. Open a challenge in the Codex and click &quot;Submit
                &amp; Evaluate&quot;.
              </p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {filteredSubmissions.slice(0, 12).map((s: {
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
                    className="flex items-center justify-between px-5 py-3.5 text-xs hover:bg-zinc-50"
                  >
                    <div>
                      <Link
                        href={`/workspace/${s.challengeSlug}`}
                        className="font-mono font-semibold text-zinc-950 hover:text-blue-700"
                      >
                        {s.challengeSlug}
                      </Link>
                      <div className="mt-0.5 text-[11px] text-zinc-500">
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
                ))}
              </div>
            )}
          </div>
        )}

        {feedTab === "unlocks" && (
          <div>
            {unlocks.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">
                Reference solutions unlock strictly after verified test completion.
              </p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {unlocks.map((u: { challengeSlug: string; bestScore: number }) => (
                  <Link
                    key={u.challengeSlug}
                    href={`/workspace/${u.challengeSlug}`}
                    className="flex items-center justify-between px-5 py-3.5 text-xs hover:bg-zinc-50"
                  >
                    <span className="font-mono font-medium text-zinc-900">{u.challengeSlug}</span>
                    <span className="font-mono font-semibold text-emerald-700">
                      {u.bestScore} pts
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {feedTab === "bookmarks" && (
          <div>
            {bookmarks.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">No bookmarks saved yet.</p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {bookmarks.map((slug) => (
                  <Link
                    key={slug}
                    href={`/workspace/${slug}`}
                    className="block px-5 py-3.5 font-mono text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                  >
                    {slug}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Achievement Vault Showcase Band */}
      <section className="cz-dark border-t border-zinc-200 p-6 sm:p-8">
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
