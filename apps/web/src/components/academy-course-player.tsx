"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Bug,
  Code2,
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
import type { PracticeChallenge } from "@/lib/academy-practice";
import type { CourseLessonContent, LessonContent } from "@/lib/courses/catalog/content/types";
import { lessonKey, readCourseProgress, saveCourseProgress } from "@/lib/course-progress";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { Markdown } from "./markdown";

type Step =
  | { kind: "lesson"; key: string; moduleIndex: number; lessonIndex: number; title: string }
  | { kind: "quiz"; key: string; moduleIndex: number; title: string }
  | { kind: "practice"; key: string; moduleIndex: number; title: string };

const LEVEL_LABEL: Record<string, MessageKey> = {
  beginner: "common.difficulty.beginner",
  easy: "common.difficulty.easy",
  normal: "common.difficulty.normal",
  intermediate: "common.difficulty.intermediate",
  hard: "common.difficulty.hard",
  legend: "common.difficulty.legend",
};

/** The id the server stores for a lesson of a lessons-only course. */
const serverLessonId = (moduleId: string, lessonIndex: number) => `${moduleId}-l${lessonIndex}`;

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
  practiceMeta = {},
}: {
  course: AcademyCourse;
  lessonContent: CourseLessonContent | null;
  practiceMeta?: Record<string, PracticeChallenge>;
}) {
  const { t, rich } = useI18n();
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
        { kind: "quiz", key: lessonKey(mod.id, "quiz"), moduleIndex, title: t("academy.player.step.quiz") } as Step,
        ...(mod.challengeSlugs.length > 0
          ? [
            {
              kind: "practice",
              key: `${mod.id}:practice`,
              moduleIndex,
              title: mod.challengeSlugs.some((slug) => practiceMeta[slug]?.isSecurityMission)
                ? t("academy.player.step.practiceBugHunt")
                : t("academy.player.step.practice"),
            } as Step,
          ]
          : []),
      ]),
    [course.modules, practiceMeta, t]
  );

  const queryClient = useQueryClient();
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
    user?: { username: string } | null;
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });
  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );
  const username = meData?.user?.username ?? null;

  // Signed-in readers keep their progress on the server too: that record is what a
  // certificate is issued from, and it follows them to any device.
  const { data: serverProgress, refetch: refetchProgress } = useQuery<{
    progress?: {
      completedLessonIds: string[];
      courseCompletedVerified: boolean;
      theoryCompletedOnly?: boolean;
      completionMode?: "verified_with_code" | "no_code" | "in_progress";
      certificateId?: string | null;
    };
  }>({
    queryKey: ["academy-progress", course.slug, username],
    queryFn: async () => (await fetch(`/api/v1/academy/${course.slug}/progress`)).json(),
    enabled: Boolean(username),
  });
  const certified = Boolean(serverProgress?.progress?.courseCompletedVerified);
  const noCodeCompleted = Boolean(serverProgress?.progress?.theoryCompletedOnly);
  const hasCertificate = certified || noCodeCompleted;
  const [syncError, setSyncError] = useState<string | null>(null);
  const [savingStep, setSavingStep] = useState(false);

  useEffect(() => {
    const serverIds = serverProgress?.progress?.completedLessonIds;
    if (!serverIds || !username) return;
    const onServer = new Set(serverIds);
    // Bring lessons read on the server into this device's view...
    setDone((prev) => {
      const next = new Set(prev);
      for (const step of steps) {
        if (step.kind === "lesson") {
          const id = serverLessonId(course.modules[step.moduleIndex]!.id, step.lessonIndex);
          if (onServer.has(id)) next.add(step.key);
        }
      }
      return next.size === prev.size ? prev : next;
    });
    // ...and record lessons read here before signing in.
    const local = readCourseProgress(course.slug);
    const missing = steps.filter(
      (step) =>
        step.kind === "lesson" &&
        local.has(step.key) &&
        !onServer.has(serverLessonId(course.modules[step.moduleIndex]!.id, step.lessonIndex))
    );
    if (missing.length === 0) return;
    void Promise.all(
      missing.map((step) =>
        step.kind === "lesson" ? recordLesson(step.moduleIndex, step.lessonIndex) : null
      )
    ).then(() => refetchProgress());
  }, [serverProgress, username]);

  // Finishing a course (either full code or No Code lessons track) can earn a badge; the summary call grants it.
  useEffect(() => {
    if (hasCertificate) void fetch("/api/v1/academy/summary").catch(() => undefined);
  }, [hasCertificate]);

  async function recordLesson(moduleIndex: number, lessonIndex: number, completed = true) {
    setSyncError(null);
    setSavingStep(true);
    try {
      const res = await fetch(`/api/v1/academy/${course.slug}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_lesson",
          lessonId: serverLessonId(course.modules[moduleIndex]!.id, lessonIndex),
          completed,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setSyncError(json?.error?.message ?? t("academy.player.error.saveLesson"));
        return false;
      }
      await refetchProgress();
      void queryClient.invalidateQueries({ queryKey: ["academy-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["my-insights"] });
      void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      return true;
    } catch {
      setSyncError(t("academy.player.error.network"));
      return false;
    } finally {
      setSavingStep(false);
    }
  }

  const isDone = (step: Step) =>
    step.kind === "practice"
      ? course.modules[step.moduleIndex]!.challengeSlugs.every((slug) => passedSlugs.has(slug))
      : done.has(step.key);
  const doneCount = steps.filter(isDone).length;
  const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
  const firstOpen = steps.findIndex((s) => !isDone(s));
  const resumeIndex = firstOpen === -1 ? 0 : firstOpen;
  const finished = doneCount === steps.length && steps.length > 0;

  function open(index: number) {
    setActiveIndex(index);
    window.history.replaceState(null, "", `#step-${index + 1}`);
    requestAnimationFrame(() =>
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  }

  function markDone(step: Step, nextVal = true) {
    setDone((prev) => {
      const next = new Set(prev);
      if (nextVal) {
        if (prev.has(step.key)) return prev;
        next.add(step.key);
      } else {
        if (!prev.has(step.key)) return prev;
        next.delete(step.key);
      }
      saveCourseProgress(course.slug, next);
      return next;
    });
    if (step.kind === "lesson" && username) {
      void recordLesson(step.moduleIndex, step.lessonIndex, nextVal);
    }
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
                {finished
                  ? t("academy.player.heading.finished")
                  : doneCount > 0
                    ? t("academy.player.heading.resume")
                    : t("academy.player.heading.start")}
              </h2>
              {finished && (
                <Badge tone="green">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                  {t("academy.player.allLessonsRead")}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-600">
              {t("academy.player.summary", {
                modules: course.modules.length,
                lessons: steps.length - course.modules.length,
                quizzes: course.modules.length,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => open(resumeIndex)}
            className="cz-mini cz-mini-solid cursor-pointer px-5 py-2.5 text-sm"
          >
            <Play className="h-4 w-4" />
            {finished
              ? t("academy.action.readAgain")
              : doneCount > 0
                ? t("academy.action.continueCourse")
                : t("academy.action.startCourse")}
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
        {hasCertificate && username ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-800">
              <Award className={`h-4 w-4 ${noCodeCompleted ? "text-sky-600" : "text-emerald-600"}`} />
              {noCodeCompleted ? (
                <span>
                  {rich("academy.player.noCodeReady", {
                    tag: (chunks) => (
                      <strong className="font-mono text-xs uppercase text-sky-800">{chunks}</strong>
                    ),
                  })}
                </span>
              ) : (
                <span>{t("academy.player.verifiedReady")}</span>
              )}
            </div>
            <Link
              href={
                serverProgress?.progress?.certificateId
                  ? `/credentials/${serverProgress.progress.certificateId}`
                  : `/certificates/${username}/${course.slug}`
              }
              className="cz-mini cz-mini-solid"
            >
              {noCodeCompleted ? t("academy.certificate.viewNoCode") : t("academy.certificate.view")}
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-xs text-zinc-500">
            {username
              ? t("academy.player.certificateHintSignedIn")
              : t("academy.player.certificateHintSignedOut")}
          </p>
        )}
      </Card>

      <div ref={readerRef} className="grid scroll-mt-20 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Syllabus */}
        <Card className="h-fit p-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <div className="flex items-center gap-1.5 px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <ListChecks className="h-3.5 w-3.5" />
            {t("academy.player.contents")}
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
                    const stepDone = isDone(step);
                    return (
                      <li key={step.key}>
                        <button
                          type="button"
                          onClick={() => open(index)}
                          aria-current={isActive ? "step" : undefined}
                          className={`flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${isActive
                            ? "bg-violet-50 font-medium text-violet-900"
                            : "text-zinc-700 hover:bg-zinc-50"
                            }`}
                        >
                          {stepDone ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : step.kind === "quiz" ? (
                            <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : step.kind === "practice" ? (
                            <Code2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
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
              <h2 className="mt-3 text-lg font-semibold text-zinc-950">
                {t("academy.player.whatYouWillLearn")}
              </h2>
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
                {doneCount > 0 && !finished
                  ? t("academy.action.continueCourse")
                  : t("academy.action.startCourse")}
              </button>
            </Card>
          ) : (
            <Card className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <span>
                  {/^module\b/i.test(activeModule.title)
                    ? activeModule.title
                    : t("academy.player.moduleHeading", {
                        number: active.moduleIndex + 1,
                        title: activeModule.title,
                      })}
                </span>
                <div className="flex items-center gap-2">
                  <span>
                    {t("academy.player.stepOf", { current: activeIndex! + 1, total: steps.length })}
                  </span>
                  {active.kind === "lesson" && (
                    <button
                      type="button"
                      disabled={savingStep}
                      onClick={() => markDone(active, !isDone(active))}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-sans text-[11px] font-semibold normal-case tracking-normal cursor-pointer transition-colors disabled:opacity-60 ${isDone(active)
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800"
                        }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {savingStep
                        ? t("common.action.saving")
                        : isDone(active)
                          ? t("academy.status.completed")
                          : t("academy.player.markCompleted")}
                    </button>
                  )}
                </div>
              </div>

              {syncError && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {syncError}
                </div>
              )}

              {active.kind === "lesson" ? (
                <LessonView title={active.title} body={lessonBody(active)} />
              ) : active.kind === "practice" ? (
                <PracticeView
                  module={activeModule}
                  meta={practiceMeta}
                  passedSlugs={passedSlugs}
                  signedIn={Boolean(username)}
                />
              ) : (
                <QuizView
                  module={activeModule}
                  picked={answers[activeModule.id]}
                  onPick={(idx) => {
                    setAnswers((prev) => ({ ...prev, [activeModule.id]: idx }));
                    if (idx === activeModule.quiz.correctIndex) markDone(active);
                  }}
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
                  {t("common.action.previous")}
                </button>
                {activeIndex! < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (active.kind === "lesson") markDone(active);
                      open(activeIndex! + 1);
                    }}
                    className="cz-mini cz-mini-solid cursor-pointer"
                  >
                    {active.kind === "lesson"
                      ? t("academy.player.next.lesson")
                      : steps[activeIndex! + 1]?.kind === "practice"
                        ? t("academy.player.next.practice")
                        : t("academy.player.next.module")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {active.kind === "lesson" && !isDone(active) && (
                      <button
                        type="button"
                        disabled={savingStep}
                        onClick={() => markDone(active, true)}
                        className="cz-mini cz-mini-solid cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t("academy.player.markCourseCompleted")}
                      </button>
                    )}
                    <Link
                      href={
                        hasCertificate && username
                          ? serverProgress?.progress?.certificateId
                            ? `/credentials/${serverProgress.progress.certificateId}`
                            : `/certificates/${username}/${course.slug}`
                          : "/academy"
                      }
                      className="cz-mini cz-mini-solid"
                    >
                      {hasCertificate && username
                        ? noCodeCompleted
                          ? t("academy.certificate.viewNoCode")
                          : t("academy.certificate.viewTitle")
                        : t("academy.player.finishAndPick")}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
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
  const { t } = useI18n();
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
                {t("academy.player.lesson.remember")}
              </div>
              <Markdown source={body.keyPoints.map((p) => `- ${p}`).join("\n")} className="mt-2" />
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-zinc-600">
          {t("academy.player.lesson.notesPending")}
        </p>
      )}
    </article>
  );
}

function QuizView({
  module: mod,
  picked,
  onPick,
}: {
  module: AcademyCourse["modules"][number];
  picked: number | undefined;
  onPick: (index: number) => void;
}) {
  const { t } = useI18n();
  const isCorrect = picked === mod.quiz.correctIndex;
  return (
    <div
      className="select-none"
      onCopyCapture={(e) => e.preventDefault()}
      onCutCapture={(e) => e.preventDefault()}
      onContextMenuCapture={(e) => e.preventDefault()}
    >
      <h2 className="mt-3 flex items-center gap-2 text-xl font-semibold text-zinc-950">
        <HelpCircle className="h-5 w-5 text-violet-500" />
        {t("academy.player.quiz.title")}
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
              className={`w-full cursor-pointer rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${selected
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
          className={`mt-3 rounded-lg border p-3 text-sm ${isCorrect
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-red-200 bg-red-50 text-red-900"
            }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> {t("academy.player.quiz.correct")}
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" /> {t("academy.player.quiz.incorrect")}
              </>
            )}
          </div>
          {isCorrect && <p className="mt-1">{mod.quiz.explanation}</p>}
        </div>
      )}

    </div>
  );
}

function PracticeView({
  module: mod,
  meta,
  passedSlugs,
  signedIn,
}: {
  module: AcademyCourse["modules"][number];
  meta: Record<string, PracticeChallenge>;
  passedSlugs: ReadonlySet<string>;
  signedIn: boolean;
}) {
  const { t } = useI18n();
  const passed = mod.challengeSlugs.filter((slug) => passedSlugs.has(slug)).length;
  return (
    <div>
      <h2 className="mt-3 flex items-center gap-2 text-xl font-semibold text-zinc-950">
        <Code2 className="h-5 w-5 text-zinc-500" />
        {t("academy.player.practice.title")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        {t("academy.player.practice.intro")}
      </p>
      <p className="mt-3 font-mono text-[11px] text-zinc-500">
        {t(signedIn ? "academy.player.practice.passed" : "academy.player.practice.passedSignIn", {
          passed,
          total: mod.challengeSlugs.length,
        })}
      </p>
      <ul className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
        {mod.challengeSlugs.map((slug) => {
          const info = meta[slug];
          const done = passedSlugs.has(slug);
          const levelKey = LEVEL_LABEL[info?.difficulty ?? ""];
          const level = levelKey ? t(levelKey) : (info?.difficulty ?? "");
          return (
            <li key={slug}>
              <Link
                href={`/workspace/${slug}`}
                className="flex items-center justify-between gap-3 px-1 py-3 hover:bg-zinc-50"
              >
                <span className="flex min-w-0 items-center gap-3">
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : info?.isSecurityMission ? (
                    <Bug className="h-4 w-4 shrink-0 text-zinc-400" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-zinc-300" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-zinc-900">
                      {info?.title ?? slug}
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-zinc-500">
                      {t(
                        info?.isSecurityMission
                          ? "academy.player.practice.bugHunt"
                          : "academy.player.practice.challenge",
                        { level }
                      )}
                    </span>
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-zinc-700">
                  {done ? t("academy.player.practice.solved") : t("academy.player.practice.openEditor")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
