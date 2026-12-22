"use client";

import React, { useState } from "react";
import Link from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Bookmark,
  Code2,
  Flame,
  GraduationCap,
  History,
  Lock,
  MapPin,
  Pencil,
  Unlock,
} from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { DonutChart, LevelBars, RankedBars } from "@/components/dashboard-charts";
import { getHandleExtensionMeta } from "@/lib/handle-extensions";
import type { MessageKey } from "@/i18n/types";

const SUB_FILTER_LABELS: Record<"all" | "passed" | "failed", MessageKey> = {
  all: "common.label.all",
  passed: "dashboard.history.filter.passed",
  failed: "dashboard.history.filter.failed",
};

interface CourseSummary {
  slug: string;
  title: string;
  language: string;
  progressPercent: number;
  lessonsCompleted: number;
  totalLessons: number;
  challengesPassed: number;
  totalChallenges: number;
  started: boolean;
  completed: boolean;
  completionMode?: "verified_with_code" | "no_code" | "in_progress";
  completedAt: string | null;
  certificateId: string | null;
}

interface Insights {
  signedIn: boolean;
  username?: string;
  kinds?: { challenges: number; bounties: number };
  byLevel?: Array<{ level: string; count: number }>;
  byEcosystem?: Array<{ id: string; name: string; count: number }>;
  courses?: CourseSummary[];
}

/**
 * The owner's private workspace: figures, charts, courses and certificates, history.
 * Sharing lives on the public profile, so it is not repeated here.
 */
export default function DashboardPage() {
  const { t, number, date } = useI18n();
  const [subFilter, setSubFilter] = useState<"all" | "passed" | "failed">("all");
  const [feedTab, setFeedTab] = useState<"submissions" | "unlocks" | "bookmarks">("submissions");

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
    enabled: Boolean(meData?.user),
  });

  const { data: insights } = useQuery<Insights>({
    queryKey: ["my-insights"],
    queryFn: async () => (await fetch("/api/v1/me/insights")).json(),
    enabled: Boolean(meData?.user),
  });

  if (isLoading) {
    return <div className="mx-auto max-w-6xl p-8 text-xs text-zinc-500">{t("dashboard.loading")}</div>;
  }

  if (!meData?.user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <Lock className="mx-auto h-8 w-8 text-zinc-400" />
          <h1 className="mt-3 text-lg font-semibold text-zinc-950">{t("dashboard.signedOut.title")}</h1>
          <p className="mt-1 text-xs text-zinc-600">
            {t("dashboard.signedOut.body")}
          </p>
          <Link href="/auth" className="cz-mini cz-mini-solid mt-5">
            {t("dashboard.signedOut.cta")}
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
  const reactionTotal = Object.values(
    (meData.social?.reactions?.counts ?? {}) as Record<string, number>
  ).reduce((a, b) => a + b, 0);

  const courses = insights?.courses ?? [];
  const completedCourses = courses.filter((c) => c.completed);
  const inProgress = courses.filter((c) => c.started && !c.completed);
  const kinds = insights?.kinds ?? { challenges: 0, bounties: 0 };

  const figures = [
    { label: t("dashboard.figures.score"), value: number(user.totalPoints) },
    { label: t("dashboard.figures.challengesPassed"), value: number(user.challengesCompleted) },
    { label: t("dashboard.figures.bountiesSolved"), value: number(user.securityMissionsCompleted) },
    { label: t("dashboard.figures.coursesCompleted"), value: number(completedCourses.length) },
    { label: t("dashboard.figures.badges"), value: number(achievements.length) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-6">
      {/* Identity */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar
            username={user.username}
            displayName={user.displayName}
            avatarUrl={user.avatarUrl}
            className="h-16 w-16 text-lg"
          />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl">
              {user.displayName}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
              <Link href={`/u/${user.username}`} className="font-mono hover:text-zinc-900">
                @{user.username}
                {extMeta ? <span className="text-zinc-700">{extMeta.ext}</span> : null}
              </Link>
              {(user.city || user.country) && (
                <span className="inline-flex items-center gap-1">
                  · <MapPin className="h-3 w-3" />
                  {[user.city, user.country].filter(Boolean).join(", ")}
                </span>
              )}
              <span>
                · {t("dashboard.identity.followers", { count: meData.social?.followersCount ?? 0 })} ·{" "}
                {t("dashboard.identity.following", { count: meData.social?.followingCount ?? 0 })} ·{" "}
                {t("dashboard.identity.reactions", { count: reactionTotal })}
              </span>
              {streak.currentDays > 0 && (
                <span className="inline-flex items-center gap-1">
                  · <Flame className="h-3 w-3" /> {t("dashboard.identity.streak", { count: streak.currentDays })}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/profile?edit=1" className="cz-mini cz-mini-ghost">
            <Pencil className="h-3.5 w-3.5" />
            {t("dashboard.actions.editProfile")}
          </Link>
          <Link href="/challenges" className="cz-mini cz-mini-solid">
            <Code2 className="h-3.5 w-3.5" />
            {t("dashboard.actions.browseChallenges")}
          </Link>
        </div>
      </header>

      {/* Headline figures */}
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 sm:grid-cols-5">
        {figures.map((f) => (
          <div key={f.label} className="bg-white px-4 py-4 last:col-span-2 sm:last:col-span-1">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{f.label}</dt>
            <dd className="mt-1 font-mono text-2xl font-semibold text-zinc-950">{f.value}</dd>
          </div>
        ))}
      </dl>

      {/* Charts */}
      <section className="mt-8 grid gap-4 lg:grid-cols-3" aria-label={t("dashboard.charts.aria")}>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-zinc-950">{t("dashboard.charts.solved.title")}</h2>
          <p className="mt-0.5 text-xs text-zinc-500">{t("dashboard.charts.solved.subtitle")}</p>
          <DonutChart
            className="mt-4"
            slices={[
              { label: t("dashboard.charts.solved.challenges"), value: kinds.challenges, color: "var(--cz-series-1)" },
              { label: t("dashboard.charts.solved.bounties"), value: kinds.bounties, color: "var(--cz-series-2)" },
            ]}
            emptyText={t("dashboard.charts.solved.empty")}
          />
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-zinc-950">{t("dashboard.charts.level.title")}</h2>
          <p className="mt-0.5 text-xs text-zinc-500">{t("dashboard.charts.level.subtitle")}</p>
          <LevelBars className="mt-4" data={insights?.byLevel ?? []} />
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-zinc-950">{t("dashboard.charts.ecosystem.title")}</h2>
          <p className="mt-0.5 text-xs text-zinc-500">{t("dashboard.charts.ecosystem.subtitle")}</p>
          <RankedBars
            className="mt-4"
            data={(insights?.byEcosystem ?? []).map((e) => ({ label: e.name, value: e.count }))}
            emptyText={t("dashboard.charts.ecosystem.empty")}
          />
        </Card>
      </section>

      {/* Courses and certificates */}
      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Award className="h-4 w-4 text-zinc-500" />
              {t("dashboard.certificates.title")}
            </h2>
            <span className="font-mono text-[11px] text-zinc-500">{number(completedCourses.length)}</span>
          </div>
          {completedCourses.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              {t("dashboard.certificates.empty")}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-200">
              {completedCourses.map((c) => (
                <li key={c.slug} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-zinc-900">{c.title}</span>
                      {c.completionMode === "no_code" && (
                        <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-sky-800">
                          {t("dashboard.certificates.noCode")}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      {c.certificateId}
                      {c.completedAt ? ` · ${date(c.completedAt)}` : ""}
                      {c.completionMode === "no_code" && c.totalChallenges > 0
                        ? ` · ${t("dashboard.certificates.coding", {
                            passed: c.challengesPassed,
                            total: c.totalChallenges,
                          })}`
                        : ""}
                    </div>
                  </div>
                  <Link
                    href={
                      c.certificateId
                        ? `/credentials/${c.certificateId}`
                        : `/certificates/${user.username}/${c.slug}`
                    }
                    className="cz-mini cz-mini-ghost shrink-0"
                  >
                    {t("dashboard.certificates.view")}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <GraduationCap className="h-4 w-4 text-zinc-500" />
              {t("dashboard.courses.title")}
            </h2>
            <Link href="/academy" className="text-xs text-zinc-500 hover:text-zinc-900">
              {t("dashboard.courses.all")}
            </Link>
          </div>
          {inProgress.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              {t("dashboard.courses.empty")}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-200">
              {inProgress.map((c) => (
                <li key={c.slug} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/academy/${c.slug}`}
                      className="truncate text-sm font-medium text-zinc-900 hover:underline"
                    >
                      {c.title}
                    </Link>
                    <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                      {number(c.progressPercent / 100, { style: "percent", maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-zinc-900"
                      style={{ width: `${c.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-zinc-500">
                    {t("dashboard.courses.progress", {
                      lessonsDone: c.lessonsCompleted,
                      lessonsTotal: c.totalLessons,
                      challengesDone: c.challengesPassed,
                      challengesTotal: c.totalChallenges,
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* History */}
      <Card className="mt-8 overflow-hidden p-0">
        <div className="flex border-b border-zinc-200">
          {(
            [
              {
                id: "submissions",
                label: t("dashboard.history.tab.submissionsCount", { count: submissions.length }),
                short: t("dashboard.history.tab.submissions"),
                Icon: History,
              },
              {
                id: "unlocks",
                label: t("dashboard.history.tab.unlocksCount", { count: unlocks.length }),
                short: t("dashboard.history.tab.unlocks"),
                Icon: Unlock,
              },
              {
                id: "bookmarks",
                label: t("dashboard.history.tab.bookmarksCount", { count: bookmarks.length }),
                short: t("dashboard.history.tab.bookmarks"),
                Icon: Bookmark,
              },
            ] as const
          ).map(({ id, label, short, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFeedTab(id)}
              className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3 text-xs font-medium transition ${feedTab === id
                ? "text-zinc-950 after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-zinc-900"
                : "text-zinc-500 hover:text-zinc-900"
                }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{short}</span>
            </button>
          ))}
        </div>

        <div className="min-h-[200px]">
          {feedTab === "submissions" && (
            <div>
              <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-2.5 text-[11px]">
                <span className="text-zinc-500">
                  {t("dashboard.history.showing", {
                    shown: Math.min(12, filteredSubmissions.length),
                    total: filteredSubmissions.length,
                  })}
                </span>
                <div className="inline-flex gap-1">
                  {(["all", "passed", "failed"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSubFilter(f)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 capitalize ${subFilter === f
                        ? "bg-zinc-900 font-medium text-white"
                        : "text-zinc-600 hover:bg-zinc-100"
                        }`}
                    >
                      {t(SUB_FILTER_LABELS[f])}
                    </button>
                  ))}
                </div>
              </div>
              {filteredSubmissions.length === 0 ? (
                <p className="p-8 text-center text-xs text-zinc-500">
                  {t("dashboard.history.submissions.empty")}
                </p>
              ) : (
                <div className="divide-y divide-zinc-200">
                  {filteredSubmissions.slice(0, 12).map(
                    (s: {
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
                        className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/workspace/${s.challengeSlug}`}
                            className="block truncate font-mono font-medium text-zinc-950 hover:underline"
                          >
                            {s.challengeSlug}
                          </Link>
                          <div className="mt-0.5 text-[11px] text-zinc-500">
                            {date(s.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <Badge tone={s.passed ? "green" : "red"}>{s.status}</Badge>
                          <span className="font-mono font-medium text-zinc-900">
                            {s.score}/{s.maxPoints}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {feedTab === "unlocks" &&
            (unlocks.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">
                {t("dashboard.history.unlocks.empty")}
              </p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {unlocks.map((u: { challengeSlug: string; bestScore: number }) => (
                  <Link
                    key={u.challengeSlug}
                    href={`/workspace/${u.challengeSlug}`}
                    className="flex items-center justify-between px-5 py-3 text-xs hover:bg-zinc-50"
                  >
                    <span className="font-mono text-zinc-900">{u.challengeSlug}</span>
                    <span className="font-mono text-zinc-600">{t("shell.account.points", { points: u.bestScore })}</span>
                  </Link>
                ))}
              </div>
            ))}

          {feedTab === "bookmarks" &&
            (bookmarks.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">{t("dashboard.history.bookmarks.empty")}</p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {bookmarks.map((slug) => (
                  <Link
                    key={slug}
                    href={`/workspace/${slug}`}
                    className="block px-5 py-3 font-mono text-xs text-zinc-900 hover:bg-zinc-50"
                  >
                    {slug}
                  </Link>
                ))}
              </div>
            ))}
        </div>
      </Card>

      {/* Badges */}
      <section className="cz-dark mt-8 rounded-xl border border-zinc-200 p-6 sm:p-8">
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
