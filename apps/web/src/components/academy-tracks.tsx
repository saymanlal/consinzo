"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@/i18n/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Play } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { readAllCourseProgress } from "@/lib/course-progress";
import { ACADEMY_TRACK_LABELS, type AcademyCourse, type AcademyTrackType } from "@/lib/academy";
import { useI18n } from "@/i18n/client";

interface CourseSummaryItem {
  slug: string;
  progressPercent: number;
  lessonsCompleted: number;
  totalLessons: number;
  challengesPassed: number;
  totalChallenges: number;
  started: boolean;
  completed: boolean;
  completionMode?: "verified_with_code" | "no_code" | "in_progress";
  certificateId?: string | null;
}

export function AcademyTracks({ courses }: { courses: readonly AcademyCourse[] }) {
  const { t, tx } = useI18n();
  const [trackFilter, setTrackFilter] = useState<"all" | AcademyTrackType>("all");

  const { data: meData } = useQuery<{
    user?: { username: string } | null;
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

  const { data: summaryData } = useQuery<{ courses?: CourseSummaryItem[] }>({
    queryKey: ["academy-summary", meData?.user?.username],
    queryFn: async () => (await fetch("/api/v1/academy/summary")).json(),
    enabled: Boolean(meData?.user),
  });

  const summaryBySlug = useMemo(() => {
    const map = new Map<string, CourseSummaryItem>();
    for (const c of summaryData?.courses ?? []) {
      map.set(c.slug, c);
    }
    return map;
  }, [summaryData?.courses]);

  // Lessons already read on this device, so a started course says "Continue".
  const [lessonsRead, setLessonsRead] = useState<Record<string, number>>({});
  useEffect(() => setLessonsRead(readAllCourseProgress()), []);

  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );

  const filtered = useMemo(
    () => (trackFilter === "all" ? courses : courses.filter((c) => c.trackType === trackFilter)),
    [courses, trackFilter]
  );

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTrackFilter("all")}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${trackFilter === "all"
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
        >
          {t("academy.tracks.filterAll", { count: courses.length })}
        </button>
        {(Object.entries(ACADEMY_TRACK_LABELS) as Array<[AcademyTrackType, string]>).map(
          ([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTrackFilter(key)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${trackFilter === key
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
            >
              {tx(`academy.track.${key}`, undefined, label)}
            </button>
          )
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const allSlugs = course.modules.flatMap((m) => m.challengeSlugs);
          const summary = summaryBySlug.get(course.slug);
          const completedCount =
            summary?.challengesPassed ?? allSlugs.filter((s) => passedSlugs.has(s)).length;
          const totalChallenges = summary?.totalChallenges ?? allSlugs.length;
          const lessonCount =
            summary?.totalLessons ?? course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
          const lessonsDone = summary?.lessonsCompleted ?? lessonsRead[course.slug] ?? 0;
          const isNoCodeDone = summary?.completionMode === "no_code";
          const isFullDone =
            summary?.completionMode === "verified_with_code" ||
            (!summary &&
              totalChallenges > 0 &&
              completedCount === totalChallenges &&
              lessonsDone >= lessonCount);
          const pct =
            summary?.progressPercent ??
            (totalChallenges > 0
              ? Math.round((completedCount / totalChallenges) * 100)
              : lessonCount > 0
                ? Math.min(100, Math.round((lessonsDone / lessonCount) * 100))
                : 0);

          return (
            <Card key={course.slug} className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="blue">
                  {tx(`academy.track.${course.trackType}`, undefined, ACADEMY_TRACK_LABELS[course.trackType])}
                </Badge>
                {isFullDone ? (
                  <Badge tone="green">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {t("academy.status.completed")}
                  </Badge>
                ) : isNoCodeDone ? (
                  <Badge tone="blue">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {t("academy.status.completedNoCode")}
                  </Badge>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                    <Clock className="h-3 w-3" />
                    {course.durationLabel ??
                      t("academy.course.estimatedHoursShort", { hours: course.estimatedHours })}
                  </span>
                )}
              </div>

              <h2 className="mt-3 text-base font-semibold text-zinc-950">
                <Link href={`/academy/${course.slug}`} className="hover:text-violet-700">
                  {course.title}
                </Link>
              </h2>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                {course.description}
              </p>

              <dl className="mt-4 grid grid-cols-3 divide-x divide-zinc-200 rounded-xl border border-zinc-200 text-center">
                {[
                  { label: t("academy.tracks.stat.modules"), value: course.modules.length },
                  { label: t("academy.tracks.stat.lessons"), value: lessonCount },
                  { label: t("academy.tracks.stat.challenges"), value: allSlugs.length },
                ].map((stat) => (
                  <div key={stat.label} className="px-2 py-2">
                    <dd className="font-mono text-sm font-semibold text-zinc-950">{stat.value}</dd>
                    <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>

              <p className="mt-3 font-mono text-[11px] text-zinc-500">
                {course.language} · {course.difficulty}
              </p>

              <div className="mt-auto pt-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                  <span>
                    {totalChallenges > 0
                      ? t("academy.tracks.progressLessonsCoding", {
                          done: lessonsDone,
                          total: lessonCount,
                          passed: completedCount,
                          challenges: totalChallenges,
                        })
                      : t("academy.tracks.progressLessons", { done: lessonsDone, total: lessonCount })}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full rounded-full transition-all ${isFullDone
                      ? "bg-emerald-500"
                      : isNoCodeDone
                        ? "bg-sky-500"
                        : "bg-gradient-to-r from-violet-500 to-cyan-400"
                      }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/academy/${course.slug}`}
                    className="cz-mini cz-mini-solid flex-1 justify-center"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {isFullDone || isNoCodeDone
                      ? t("academy.action.reviewCourse")
                      : lessonsDone > 0 || completedCount > 0
                        ? t("academy.action.continueCourse")
                        : t("academy.action.startCourse")}
                  </Link>
                  {(isFullDone || isNoCodeDone) && meData?.user?.username && (
                    <Link
                      href={
                        summary?.certificateId
                          ? `/credentials/${summary.certificateId}`
                          : `/certificates/${meData.user.username}/${course.slug}`
                      }
                      className="cz-mini cz-mini-ghost shrink-0"
                    >
                      {t("academy.certificate.link")}
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
