"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Play,
  XCircle,
} from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import type { AcademyCourse } from "@/lib/academy";
import type { CourseLessonContent, LessonContent } from "@/lib/courses/catalog/content/types";
import { lessonKey, readCourseProgress, saveCourseProgress } from "@/lib/course-progress";
import { Markdown } from "./markdown";

type Step =
  | { kind: "lesson"; key: string; moduleIndex: number; lessonIndex: number; title: string }
  | { kind: "quiz"; key: string; moduleIndex: number; title: string };

function normalise(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Reads a course one lesson at a time: start or continue, move forward and back, take the
 * quiz that closes each module, then practise on the linked challenges.
 */
export function AcademyCoursePlayer({
  course,
  lessonContent,
}: {
  course: AcademyCourse;
  lessonContent: CourseLessonContent | null;
}) {
  const steps = useMemo<Step[]>(
    () =>
      course.modules.flatMap((mod, moduleIndex) => [
        ...mod.lessons.map(
          (title, lessonIndex): Step => ({
            kind: "lesson",
            key: lessonKey(mod.id, lessonIndex),
            moduleIndex,
            lessonIndex,
            title,
          })
        ),
        { kind: "quiz", key: lessonKey(mod.id, "quiz"), moduleIndex, title: "Module quiz" } as Step,
      ]),
    [course.modules]
  );

  const [done, setDone] = useState<Set<string>>(new Set());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const readerRef = useRef<HTMLDivElement>(null);

  useEffect(() => setDone(readCourseProgress(course.slug)), [course.slug]);

  // A link such as #step-4 opens that step directly, so a refresh keeps the reader's place.
  useEffect(() => {
    const match = /^#step-(\d+)$/.exec(window.location.hash);
    const index = match ? Number(match[1]) - 1 : -1;
    if (index >= 0 && index < steps.length) setActiveIndex(index);
  }, [steps.length]);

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

  const doneCount = steps.filter((s) => done.has(s.key)).length;
  const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
  const firstOpen = steps.findIndex((s) => !done.has(s.key));
  const resumeIndex = firstOpen === -1 ? 0 : firstOpen;
  const finished = doneCount === steps.length && steps.length > 0;

  function open(index: number) {
    setActiveIndex(index);
    window.history.replaceState(null, "", `#step-${index + 1}`);
    requestAnimationFrame(() =>
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }

  function markDone(key: string) {
    setDone((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev).add(key);
      saveCourseProgress(course.slug, next);
      return next;
    });
  }

  function lessonBody(step: Extract<Step, { kind: "lesson" }>): LessonContent | null {
    const list = lessonContent?.[course.modules[step.moduleIndex]!.id];
    if (!list) return null;
    return (
      list.find((l) => normalise(l.title) === normalise(step.title)) ?? list[step.lessonIndex] ?? null
    );
  }

  const active = activeIndex === null ? null : (steps[activeIndex] ?? null);
  const activeModule = active ? course.modules[active.moduleIndex]! : null;

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-zinc-950">
                {finished ? "Course finished" : doneCount > 0 ? "Pick up where you left off" : "Ready to start?"}
              </h2>
              {finished && (
                <Badge tone="green">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                  All lessons read
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-600">
              {course.modules.length} modules · {steps.length - course.modules.length} lessons ·{" "}
              {course.modules.length} quizzes. Read a lesson, press next, and your place is saved
              on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => open(resumeIndex)}
            className="cz-mini cz-mini-solid cursor-pointer px-5 py-2.5 text-sm"
          >
            <Play className="h-4 w-4" />
            {finished ? "Read again" : doneCount > 0 ? "Continue course" : "Start course"}
          </button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            {doneCount}/{steps.length} · {pct}%
          </span>
        </div>
      </Card>

      <div ref={readerRef} className="grid scroll-mt-20 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Syllabus */}
        <Card className="h-fit p-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <div className="flex items-center gap-1.5 px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <ListChecks className="h-3.5 w-3.5" />
            Course contents
          </div>
          <ol className="space-y-3">
            {course.modules.map((mod, moduleIndex) => (
              <li key={mod.id}>
                <div className="px-2 text-xs font-semibold text-zinc-950">
                  <span className="mr-1.5 font-mono text-zinc-400">
                    {String(moduleIndex + 1).padStart(2, "0")}
                  </span>
                  {mod.title}
                </div>
                <ul className="mt-1">
                  {steps.map((step, index) => {
                    if (step.moduleIndex !== moduleIndex) return null;
                    const isActive = index === activeIndex;
                    const isDone = done.has(step.key);
                    return (
                      <li key={step.key}>
                        <button
                          type="button"
                          onClick={() => open(index)}
                          aria-current={isActive ? "step" : undefined}
                          className={`flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                            isActive
                              ? "bg-violet-50 font-medium text-violet-900"
                              : "text-zinc-700 hover:bg-zinc-50"
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : step.kind === "quiz" ? (
                            <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : (
                            <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-300" />
                          )}
                          <span>{step.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </Card>

        {/* Reader */}
        <div className="min-w-0">
          {!active || !activeModule ? (
            <Card className="p-6 sm:p-8">
              <BookOpen className="h-6 w-6 text-violet-500" />
              <h2 className="mt-3 text-lg font-semibold text-zinc-950">What you will learn</h2>
              <ol className="mt-4 space-y-4">
                {course.modules.map((mod, i) => (
                  <li key={mod.id} className="flex gap-3">
                    <span className="mt-0.5 font-mono text-xs text-zinc-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-zinc-950">{mod.title}</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-600">{mod.summary}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => open(resumeIndex)}
                className="cz-mini cz-mini-solid mt-6 cursor-pointer px-5 py-2.5 text-sm"
              >
                <Play className="h-4 w-4" />
                {doneCount > 0 && !finished ? "Continue course" : "Start course"}
              </button>
            </Card>
          ) : (
            <Card className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <span>
                  {/^module\b/i.test(activeModule.title)
                    ? activeModule.title
                    : `Module ${active.moduleIndex + 1} · ${activeModule.title}`}
                </span>
                <span>
                  Step {activeIndex! + 1} of {steps.length}
                </span>
              </div>

              {active.kind === "lesson" ? (
                <LessonView title={active.title} body={lessonBody(active)} />
              ) : (
                <QuizView
                  module={activeModule}
                  picked={answers[activeModule.id]}
                  onPick={(idx) => {
                    setAnswers((prev) => ({ ...prev, [activeModule.id]: idx }));
                    if (idx === activeModule.quiz.correctIndex) markDone(active.key);
                  }}
                  passedSlugs={passedSlugs}
                />
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => open(activeIndex! - 1)}
                  className="cz-mini cz-mini-ghost cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                {activeIndex! < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (active.kind === "lesson") markDone(active.key);
                      open(activeIndex! + 1);
                    }}
                    className="cz-mini cz-mini-solid cursor-pointer"
                  >
                    {active.kind === "lesson" ? "Done, next" : "Next module"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Link href="/academy" className="cz-mini cz-mini-solid">
                    Finish and pick another course
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function LessonView({ title, body }: { title: string; body: LessonContent | null }) {
  return (
    <article>
      <h2 className="mt-3 text-xl font-semibold text-zinc-950 sm:text-2xl">{title}</h2>
      {body ? (
        <>
          <Markdown source={body.explain.join("\n\n")} className="mt-4" />
          {body.example && (
            <figure className="mt-5">
              <Markdown source={`\`\`\`${body.example.lang}\n${body.example.code}\n\`\`\``} />
              <figcaption className="mt-2 text-xs leading-relaxed text-zinc-500">
                {body.example.caption}
              </figcaption>
            </figure>
          )}
          {body.keyPoints.length > 0 && (
            <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Remember
              </div>
              <Markdown source={body.keyPoints.map((p) => `- ${p}`).join("\n")} className="mt-2" />
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-zinc-600">
          The notes for this lesson are still being written. Carry on to the next one; your place
          is kept.
        </p>
      )}
    </article>
  );
}

function QuizView({
  module: mod,
  picked,
  onPick,
  passedSlugs,
}: {
  module: AcademyCourse["modules"][number];
  picked: number | undefined;
  onPick: (index: number) => void;
  passedSlugs: ReadonlySet<string>;
}) {
  const isCorrect = picked === mod.quiz.correctIndex;
  return (
    <div>
      <h2 className="mt-3 flex items-center gap-2 text-xl font-semibold text-zinc-950">
        <HelpCircle className="h-5 w-5 text-violet-500" />
        Check what you learned
      </h2>
      <p className="mt-3 text-sm font-medium text-zinc-800">{mod.quiz.prompt}</p>
      <div className="mt-4 space-y-2">
        {mod.quiz.options.map((opt, idx) => {
          const selected = picked === idx;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onPick(idx)}
              className={`w-full cursor-pointer rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                selected
                  ? idx === mod.quiz.correctIndex
                    ? "border-emerald-600 bg-emerald-50 font-medium text-emerald-900"
                    : "border-red-500 bg-red-50 text-red-900"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== undefined && (
        <div
          className={`mt-3 rounded-lg border p-3 text-sm ${
            isCorrect
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Correct
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" /> Not quite, try another answer
              </>
            )}
          </div>
          {isCorrect && <p className="mt-1">{mod.quiz.explanation}</p>}
        </div>
      )}

      {mod.challengeSlugs.length > 0 && (
        <div className="mt-7">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Now practise
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {mod.challengeSlugs.map((slug) => (
              <Link
                key={slug}
                href={`/workspace/${slug}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs hover:bg-zinc-50"
              >
                <span className="flex min-w-0 items-center gap-2 font-mono text-zinc-800">
                  {passedSlugs.has(slug) && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  )}
                  <span className="truncate">{slug}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
