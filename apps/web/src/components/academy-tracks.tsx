"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, Clock } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import {
  ACADEMY_TRACK_LABELS,
  type AcademyCourse,
  type AcademyTrackType,
} from "@/lib/academy";

export function AcademyTracks({ courses }: { courses: readonly AcademyCourse[] }) {
  const [trackFilter, setTrackFilter] = useState<"all" | AcademyTrackType>("all");

  const { data: meData } = useQuery<{
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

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
          className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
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
              className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const allSlugs = course.modules.flatMap((m) => m.challengeSlugs);
          const completedCount = allSlugs.filter((s) => passedSlugs.has(s)).length;
          const pct = allSlugs.length > 0 ? Math.round((completedCount / allSlugs.length) * 100) : 0;

          return (
            <Card key={course.slug} className="p-6 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="blue">{ACADEMY_TRACK_LABELS[course.trackType]}</Badge>
                    <Badge tone="neutral">{course.ecosystemId}</Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                    <Clock className="h-3 w-3" />
                    {course.durationLabel ?? `~${course.estimatedHours}h`}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-zinc-950">
                  <Link href={`/academy/${course.slug}`} className="hover:text-blue-700">
                    {course.title}
                  </Link>
                </h2>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {course.language} · {course.difficulty}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600">{course.description}</p>

                {(course.hasTheoryAssessment || course.guidedProjects?.length) && (
                  <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-blue-800">
                    <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5">
                      {course.modules.reduce((acc, m) => acc + m.lessons.length, 0)} Tutor Lessons
                    </span>
                    {course.totalTheoryQuestions ? (
                      <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5">
                        {course.totalTheoryQuestions} Theory Qs
                      </span>
                    ) : null}
                    {course.guidedProjects?.length ? (
                      <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5">
                        {course.guidedProjects.length} Projects
                      </span>
                    ) : null}
                  </div>
                )}

                {course.prerequisites.length > 0 && (
                  <div className="mt-3 text-[11px] text-zinc-500">
                    Prerequisites:{" "}
                    <span className="font-mono text-zinc-700">
                      {course.prerequisites
                        .map((pre) => courses.find((c) => c.slug === pre)?.title ?? pre)
                        .join(", ")}
                    </span>
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                    <span>Verified Progress</span>
                    <span>
                      {completedCount}/{allSlugs.length} challenges ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Modules ({course.modules.length})
                  </div>
                  {course.modules.map((mod) => (
                    <div
                      key={mod.id}
                      className="flex items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium text-zinc-800">{mod.title}</span>
                      <span className="font-mono text-[11px] text-zinc-500 shrink-0 ml-2">
                        {mod.challengeSlugs.filter((s) => passedSlugs.has(s)).length}/
                        {mod.challengeSlugs.length}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                <Link
                  href={`/academy/${course.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Course &amp; Quizzes
                </Link>
                {pct === 100 && (
                  <Badge tone="green">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Completed
                  </Badge>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
