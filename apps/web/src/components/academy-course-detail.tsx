"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import type { AcademyCourse } from "@/lib/academy";
import type { PublicTheoryQuestion } from "@/lib/courses/complete-solidity-1/types";
import { AcademySolidityWorkspace } from "./academy-solidity-workspace";

export function AcademyCourseDetail({
  course,
  publicTheoryQuestions = [],
}: {
  course: AcademyCourse;
  publicTheoryQuestions?: readonly PublicTheoryQuestion[];
}) {
  const hasRichWorkspace =
    Boolean(course.hasTheoryAssessment) ||
    Boolean(course.guidedProjects?.length) ||
    course.modules.some((m) => Boolean(m.detailedLessons?.length));

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const { data: meData } = useQuery<{
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
    enabled: !hasRichWorkspace,
  });

  if (hasRichWorkspace) {
    return (
      <AcademySolidityWorkspace
        course={course}
        publicTheoryQuestions={publicTheoryQuestions}
      />
    );
  }

  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );

  const allSlugs = course.modules.flatMap((m) => m.challengeSlugs);
  const completedCount = allSlugs.filter((s) => passedSlugs.has(s)).length;
  const pct = allSlugs.length > 0 ? Math.round((completedCount / allSlugs.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <div className="font-semibold text-zinc-950">Your progress</div>
            <div className="text-zinc-500">
              {allSlugs.length > 0
                ? `${completedCount} of ${allSlugs.length} challenges passed (${pct}%)`
                : "This course is lessons and quizzes for now. Coding challenges for it are coming."}
            </div>
          </div>
          {allSlugs.length === 0 ? (
            <Badge tone="blue">Theory course</Badge>
          ) : pct === 100 ? (
            <Badge tone="green">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
              Course Completed (Verified)
            </Badge>
          ) : (
            <Badge tone="neutral">In Progress</Badge>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <div className="space-y-6">
        {course.modules.map((mod) => {
          const picked = selectedAnswers[mod.id];
          const isCorrect = picked === mod.quiz.correctIndex;
          return (
            <Card key={mod.id} className="p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-zinc-950">{mod.title}</h2>
                <p className="mt-1 text-xs text-zinc-600">{mod.summary}</p>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Lessons
                  </div>
                  <ul className="space-y-1.5 text-xs text-zinc-700 list-disc pl-4">
                    {mod.lessons.map((lesson) => (
                      <li key={lesson}>{lesson}</li>
                    ))}
                  </ul>

                  {mod.challengeSlugs.length > 0 && (
                    <div className="pt-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Practice challenges
                    </div>
                  )}
                  <div className="space-y-2">
                    {mod.challengeSlugs.map((slug) => {
                      const done = passedSlugs.has(slug);
                      return (
                        <Link
                          key={slug}
                          href={`/workspace/${slug}`}
                          className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2 text-xs hover:bg-zinc-50"
                        >
                          <span className="flex items-center gap-2 font-mono text-zinc-800">
                            {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />}
                            {slug}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
                    <HelpCircle className="h-4 w-4 text-blue-700" />
                    Quick quiz
                  </div>
                  <p className="text-xs font-medium text-zinc-800">{mod.quiz.prompt}</p>
                  <div className="space-y-2">
                    {mod.quiz.options.map((opt, idx) => {
                      const selected = picked === idx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [mod.id]: idx }))
                          }
                          className={`w-full text-left rounded border px-3 py-2 text-xs cursor-pointer transition-colors ${
                            selected
                              ? idx === mod.quiz.correctIndex
                                ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-medium"
                                : "border-red-500 bg-red-50 text-red-900"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <div
                      className={`rounded border p-2.5 text-xs ${
                        isCorrect
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-red-200 bg-red-50 text-red-900"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" /> Not quite
                          </>
                        )}
                      </div>
                      <p className="mt-1">{mod.quiz.explanation}</p>
                    </div>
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
