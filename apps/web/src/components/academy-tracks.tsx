"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, Play } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { readAllCourseProgress } from "@/lib/course-progress";
import { ACADEMY_TRACK_LABELS, type AcademyCourse, type AcademyTrackType } from "@/lib/academy";

export function AcademyTracks({ courses }: { courses: readonly AcademyCourse[] }) {
  const [trackFilter, setTrackFilter] = useState<"all" | AcademyTrackType>("all");

  const { data: meData } = useQuery<{
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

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
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            trackFilter === "all"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          All Courses ({courses.length})
        </button>
        {(Object.entries(ACADEMY_TRACK_LABELS) as Array<[AcademyTrackType, string]>).map(
          ([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTrackFilter(key)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                trackFilter === key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {label}
            </button>
          )
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const allSlugs = course.modules.flatMap((m) => m.challengeSlugs);
          const completedCount = allSlugs.filter((s) => passedSlugs.has(s)).length;
          const pct =
            allSlugs.length > 0 ? Math.round((completedCount / allSlugs.length) * 100) : 0;
          const lessonCount = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

          return (
            <Card key={course.slug} className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="blue">{ACADEMY_TRACK_LABELS[course.trackType]}</Badge>
                {pct === 100 && allSlugs.length > 0 ? (
                  <Badge tone="green">Completed</Badge>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                    <Clock className="h-3 w-3" />
                    {course.durationLabel ?? `~${course.estimatedHours}h`}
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
                  { label: "Modules", value: course.modules.length },
                  { label: "Lessons", value: lessonCount },
                  { label: "Challenges", value: allSlugs.length },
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
                {allSlugs.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                      <span>
                        {completedCount}/{allSlugs.length} passed
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] leading-relaxed text-zinc-500">
                    {lessonCount} lessons to read, with a quiz after each module.
                  </p>
                )}
                <Link
                  href={`/academy/${course.slug}`}
                  className="cz-mini cz-mini-solid mt-4 w-full justify-center"
                >
                  <Play className="h-3.5 w-3.5" />
                  {(completedCount > 0 && pct < 100) || (lessonsRead[course.slug] ?? 0) > 0
                    ? "Continue course"
                    : "Start course"}
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
