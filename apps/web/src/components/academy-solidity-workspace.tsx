"use client";

import React, { useMemo, useState } from "react";
import Link from "@/i18n/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  FolderGit2,
  HelpCircle,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  XCircle,
} from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import type { AcademyCourse } from "@/lib/academy";
import type { AcademyCourseProgressSnapshot } from "@/lib/academy-progress";
import type {
  AcademyGuidedProject,
  AcademyTutorLesson,
  PublicTheoryQuestion,
  TheoryDifficulty,
  TheoryFormat,
} from "@/lib/courses/complete-solidity-1/types";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";

type WorkspaceTab = "curriculum" | "theory" | "challenges" | "projects";

const FORMAT_LABELS: Record<TheoryFormat, MessageKey> = {
  mcq: "academy.workspace.format.mcq",
  "true-false": "academy.workspace.format.trueFalse",
  "fill-blank": "academy.workspace.format.fillBlank",
  "predict-output": "academy.workspace.format.predictOutput",
  "find-error": "academy.workspace.format.findError",
  "explain-concept": "academy.workspace.format.explainConcept",
  "real-world-scenario": "academy.workspace.format.realWorldScenario",
};

const THEORY_FILTER_LABELS: Record<"all" | TheoryDifficulty, MessageKey> = {
  all: "academy.workspace.theory.filter.all",
  easy: "academy.workspace.theory.filter.easy",
  medium: "academy.workspace.theory.filter.medium",
  hard: "academy.workspace.theory.filter.hard",
};

const THEORY_DIFFICULTY_LABELS: Record<TheoryDifficulty, MessageKey> = {
  easy: "academy.workspace.theory.difficulty.easy",
  medium: "academy.workspace.theory.difficulty.medium",
  hard: "academy.workspace.theory.difficulty.hard",
};

/** The prerequisite course's own title, shown as written. */
const PREREQUISITE_COURSE_TITLE = "Programming & Smart Contracts from Zero";

const CHALLENGE_TIER_MAP: Array<{
  title: MessageKey;
  difficultyLabel: MessageKey;
  tone: "green" | "blue" | "amber" | "red";
  slugs: readonly string[];
}> = [
    {
      title: "academy.workspace.tier.basics",
      difficultyLabel: "academy.workspace.tierLevel.easy",
      tone: "green",
      slugs: [
        "cs1-hello-solidity",
        "cs1-store-your-name",
        "cs1-store-your-age",
        "cs1-favorite-number",
        "cs1-return-a-number",
        "cs1-addition",
        "cs1-subtraction",
        "cs1-even-or-odd",
        "cs1-compare-two-numbers",
        "cs1-simple-calculator",
      ],
    },
    {
      title: "academy.workspace.tier.variablesFunctions",
      difficultyLabel: "academy.workspace.tierLevel.easyAdvanced",
      tone: "blue",
      slugs: [
        "cs1-student-information",
        "cs1-public-private-variables",
        "cs1-owner-constructor",
        "cs1-require-validation",
        "cs1-update-stored-value",
        "cs1-voting-eligibility",
        "cs1-view-function",
        "cs1-pure-function",
        "cs1-enum-order-status",
        "cs1-emit-an-event",
      ],
    },
    {
      title: "academy.workspace.tier.dataStructures",
      difficultyLabel: "academy.workspace.tierLevel.medium",
      tone: "amber",
      slugs: [
        "cs1-student-marks-array",
        "cs1-dynamic-array-insertion",
        "cs1-array-retrieval",
        "cs1-student-id-mapping",
        "cs1-student-struct",
        "cs1-wallet-balance-mapping",
        "cs1-attendance-manager",
        "cs1-product-inventory",
        "cs1-library-management",
        "cs1-employee-records",
      ],
    },
    {
      title: "academy.workspace.tier.intermediate",
      difficultyLabel: "academy.workspace.tierLevel.medium",
      tone: "amber",
      slugs: [
        "cs1-basic-bank-account",
        "cs1-deposit-ether",
        "cs1-withdrawal",
        "cs1-owner-only-modifier",
        "cs1-inheritance",
        "cs1-interface-implementation",
        "cs1-receive-ether",
        "cs1-safe-ether-transfer",
        "cs1-crowdfunding",
        "cs1-voting-contract",
      ],
    },
    {
      title: "academy.workspace.tier.realWorld",
      difficultyLabel: "academy.workspace.tierLevel.hard",
      tone: "red",
      slugs: [
        "cs1-basic-erc20-token",
        "cs1-basic-erc721-nft",
        "cs1-certificate-verification",
        "cs1-decentralized-student-records",
        "cs1-donation-manager",
        "cs1-expense-tracker",
        "cs1-crowdfunding-platform",
        "cs1-product-ownership-registry",
        "cs1-civic-complaint-registration",
        "cs1-mini-web3-backend",
      ],
    },
  ];

export function AcademySolidityWorkspace({
  course,
  publicTheoryQuestions,
}: {
  course: AcademyCourse;
  publicTheoryQuestions: readonly PublicTheoryQuestion[];
}) {
  const { t, rich } = useI18n();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("curriculum");
  const [selectedModuleId, setSelectedModuleId] = useState<string>(course.modules[0]?.id ?? "");
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    course.modules[0]?.detailedLessons?.[0]?.id ?? ""
  );
  const [inlineLessonAnswers, setInlineLessonAnswers] = useState<Record<string, number>>({});
  const [theoryDifficultyFilter, setTheoryDifficultyFilter] = useState<"all" | TheoryDifficulty>("all");
  const [theoryDrafts, setTheoryDrafts] = useState<Record<string, string>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    course.guidedProjects?.[0]?.id ?? ""
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: meData } = useQuery<{ user?: { username: string } | null }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });
  const username = meData?.user?.username ?? null;

  const { data: progressData } = useQuery<{ progress: AcademyCourseProgressSnapshot }>({
    queryKey: ["academy-course-progress", course.slug, username],
    queryFn: async () => {
      const res = await fetch(`/api/v1/academy/${course.slug}/progress`);
      if (!res.ok) throw new Error("Failed to load course progress");
      return res.json();
    },
  });

  const progress = progressData?.progress;
  const completedLessonSet = useMemo(
    () => new Set(progress?.completedLessonIds ?? []),
    [progress?.completedLessonIds]
  );
  const passedChallengeSet = useMemo(
    () => new Set(progress?.passedChallengeSlugs ?? []),
    [progress?.passedChallengeSlugs]
  );

  const toggleLessonMutation = useMutation({
    mutationFn: async (vars: { lessonId: string; completed: boolean }) => {
      setActionError(null);
      const res = await fetch(`/api/v1/academy/${course.slug}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_lesson", ...vars }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message ?? t("academy.workspace.error.saveLesson"));
      }
      return json as { progress: AcademyCourseProgressSnapshot };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["academy-course-progress", course.slug, username], data);
      void queryClient.invalidateQueries({ queryKey: ["academy-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["my-insights"] });
      void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    },
    onError: (err: Error) => {
      setActionError(err.message);
    },
  });

  const submitTheoryMutation = useMutation({
    mutationFn: async (vars: { questionId: string; answer: string }) => {
      setActionError(null);
      const res = await fetch(`/api/v1/academy/${course.slug}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit_theory", ...vars }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message ?? t("academy.workspace.error.gradeTheory"));
      }
      return json as { progress: AcademyCourseProgressSnapshot };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["academy-course-progress", course.slug, username], data);
      void queryClient.invalidateQueries({ queryKey: ["academy-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["my-insights"] });
      void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    },
    onError: (err: Error) => {
      setActionError(err.message);
    },
  });

  const activeModule = useMemo(
    () => course.modules.find((m) => m.id === selectedModuleId) ?? course.modules[0],
    [course.modules, selectedModuleId]
  );

  const moduleLessons: readonly AcademyTutorLesson[] = activeModule?.detailedLessons ?? [];
  const activeLesson: AcademyTutorLesson | undefined = useMemo(
    () => moduleLessons.find((l) => l.id === selectedLessonId) ?? moduleLessons[0],
    [moduleLessons, selectedLessonId]
  );

  const filteredTheoryQuestions = useMemo(() => {
    if (theoryDifficultyFilter === "all") return publicTheoryQuestions;
    return publicTheoryQuestions.filter((q) => q.difficulty === theoryDifficultyFilter);
  }, [publicTheoryQuestions, theoryDifficultyFilter]);

  const activeProject: AcademyGuidedProject | undefined = useMemo(
    () =>
      course.guidedProjects?.find((p) => p.id === selectedProjectId) ?? course.guidedProjects?.[0],
    [course.guidedProjects, selectedProjectId]
  );

  const lessonsDone = progress?.lessonsCompletedCount ?? 0;
  const lessonsTotal = progress?.totalLessonsCount ?? 94;
  const theoryCorrect = progress?.theoryCorrectCount ?? 0;
  const theoryAnswered = progress?.theoryAnsweredCount ?? 0;
  const theoryTotal = progress?.theoryTotalCount ?? publicTheoryQuestions.length;
  const challengesDone = progress?.challengesPassedCount ?? 0;
  const challengesTotal = progress?.totalChallengesCount ?? 50;
  const projectsDone = progress?.projectsCompletedCount ?? 0;
  const projectsTotal = progress?.totalProjectsCount ?? (course.guidedProjects?.length ?? 4);
  const modulesDone = progress?.modulesCompletedCount ?? 0;
  const modulesTotal = progress?.totalModulesCount ?? course.modules.length;
  const overallPct = progress?.overallProgressPercent ?? 0;

  return (
    <div className="space-y-6">
      {/* Prerequisite Recommendation / Verification Banner */}
      {course.prerequisites.length > 0 && (
        <Card className="p-4 border-zinc-200 bg-zinc-50/70">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              {progress?.prerequisitesCompleted ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              ) : (
                <Compass className="h-4 w-4 text-blue-700 shrink-0" />
              )}
              <div>
                <span className="font-semibold text-zinc-950">
                  {rich(
                    "academy.workspace.prerequisite.label",
                    {
                      link: (chunks) => (
                        <Link
                          href="/academy/programming-from-zero"
                          className="text-blue-700 hover:underline"
                        >
                          {chunks}
                        </Link>
                      ),
                    },
                    { course: PREREQUISITE_COURSE_TITLE }
                  )}
                </span>
                <p className="text-zinc-600 mt-0.5">
                  {progress?.prerequisitesCompleted
                    ? t("academy.workspace.prerequisite.verified")
                    : t("academy.workspace.prerequisite.recommended")}
                </p>
              </div>
            </div>
            <Badge tone={progress?.prerequisitesCompleted ? "green" : "neutral"}>
              {progress?.prerequisitesCompleted
                ? t("academy.workspace.prerequisite.met")
                : t("academy.workspace.prerequisite.recommendedPath")}
            </Badge>
          </div>
        </Card>
      )}

      {/* Separated Persistent Verified Course Dashboard */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-zinc-950">
                {t("academy.workspace.progress.title")}
              </h2>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              {t("academy.workspace.progress.requirements")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!progress?.signedIn && (
              <Link
                href={`/auth?next=/academy/${course.slug}`}
                className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100"
              >
                {t("academy.workspace.progress.signIn")}
              </Link>
            )}
            {progress?.courseCompletedVerified ? (
              <Badge tone="green">
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                {t("academy.workspace.progress.verified")}
              </Badge>
            ) : progress?.theoryCompletedOnly ? (
              <Badge tone="blue">
                <Award className="mr-1 h-3.5 w-3.5" />
                {t("academy.status.completedNoCode")}
              </Badge>
            ) : (
              <Badge tone="neutral">{t("academy.workspace.progress.overall", { percent: overallPct })}</Badge>
            )}
            {(progress?.courseCompletedVerified || progress?.theoryCompletedOnly) && username && (
              <Link
                href={
                  progress.certificateId
                    ? `/credentials/${progress.certificateId}`
                    : `/certificates/${username}/${course.slug}`
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-900 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Award className="h-3.5 w-3.5" />
                {progress.theoryCompletedOnly
                  ? t("academy.certificate.viewNoCode")
                  : t("academy.certificate.viewTitle")}
              </Link>
            )}
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full bg-emerald-600 transition-all"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="text-zinc-500">{t("academy.workspace.stat.lessons")}</div>
            <div className="mt-1 font-mono text-base font-semibold text-zinc-950">
              {lessonsDone} / {lessonsTotal}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="text-zinc-500">{t("academy.workspace.stat.theory")}</div>
            <div className="mt-1 font-mono text-base font-semibold text-zinc-950">
              {theoryCorrect} / {theoryTotal}{" "}
              <span className="text-[11px] font-normal text-zinc-500">
                {t("academy.workspace.stat.theoryAnswered", { count: theoryAnswered })}
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="text-zinc-500">{t("academy.workspace.stat.solveDeck")}</div>
            <div className="mt-1 font-mono text-base font-semibold text-zinc-950">
              {challengesDone} / {challengesTotal}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="text-zinc-500">{t("academy.workspace.stat.modules")}</div>
            <div className="mt-1 font-mono text-base font-semibold text-zinc-950">
              {modulesDone} / {modulesTotal}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="text-zinc-500">{t("academy.workspace.stat.projects")}</div>
            <div className="mt-1 font-mono text-base font-semibold text-zinc-950">
              {projectsDone} / {projectsTotal}
            </div>
          </div>
        </div>

        {actionError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
      </Card>

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("curriculum")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${activeTab === "curriculum"
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t("academy.workspace.tab.curriculum", { count: lessonsTotal })}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("theory")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${activeTab === "theory"
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          {t("academy.workspace.tab.theory", { count: theoryTotal })}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("challenges")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${activeTab === "challenges"
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
        >
          <Terminal className="h-3.5 w-3.5" />
          {t("academy.workspace.tab.challenges", { count: challengesTotal })}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("projects")}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${activeTab === "projects"
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
        >
          <FolderGit2 className="h-3.5 w-3.5" />
          {t("academy.workspace.tab.projects", { count: projectsTotal })}
        </button>
      </div>

      {/* TAB 1: CURRICULUM & 94 TUTOR LESSONS */}
      {activeTab === "curriculum" && activeModule && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Rail: 8 Prerequisite Modules + Lesson Picker */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {t("academy.workspace.modules.title")}
              </div>
              <div className="space-y-1.5">
                {course.modules.map((mod, idx) => {
                  const modStat = progress?.modules.find((m) => m.moduleId === mod.id);
                  const isSelected = mod.id === activeModule.id;
                  const modPassed = mod.challengeSlugs.filter((s) =>
                    passedChallengeSet.has(s)
                  ).length;

                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setSelectedModuleId(mod.id);
                        setSelectedLessonId(mod.detailedLessons?.[0]?.id ?? "");
                      }}
                      className={`w-full text-left rounded-md border px-3 py-2.5 text-xs transition-colors cursor-pointer ${isSelected
                        ? "border-blue-600 bg-blue-50/70 text-zinc-950"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {idx + 1}. {mod.title.replace(/^Module \d+:\s*/, "")}
                        </span>
                        {modStat?.completed && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-zinc-500">
                        <span>
                          {t("academy.workspace.modules.lessons", {
                            done: modStat?.lessonsCompleted ?? 0,
                            total: mod.lessons.length,
                          })}
                        </span>
                        <span>
                          {t("academy.workspace.modules.challenges", {
                            done: modPassed,
                            total: mod.challengeSlugs.length,
                          })}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {t("academy.workspace.modules.lessonList", { count: moduleLessons.length })}
              </div>
              <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                {moduleLessons.map((lesson) => {
                  const done = completedLessonSet.has(lesson.id);
                  const isCurrent = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setSelectedLessonId(lesson.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded border px-2.5 py-2 text-left text-xs cursor-pointer ${isCurrent
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                    >
                      <span className="truncate">
                        {lesson.order}. {lesson.title}
                      </span>
                      {done && (
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${isCurrent ? "text-emerald-300" : "text-emerald-700"
                            }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {t("academy.workspace.modules.challengeList", {
                  count: activeModule.challengeSlugs.length,
                })}
              </div>
              <div className="space-y-1.5">
                {activeModule.challengeSlugs.map((slug) => {
                  const done = passedChallengeSet.has(slug);
                  return (
                    <Link
                      key={slug}
                      href={`/workspace/${slug}`}
                      className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2 text-xs hover:bg-zinc-50"
                    >
                      <span className="flex items-center gap-2 font-mono text-zinc-800 truncate">
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Code2 className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                        )}
                        <span className="truncate">{slug}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right Pane: 12-Section Beginner Tutor Lesson Reader */}
          <div className="lg:col-span-8 space-y-5">
            {activeLesson && (
              <Card className="p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-blue-700">
                      {t("academy.workspace.lesson.eyebrow", {
                        module: activeModule.title,
                        number: activeLesson.order,
                      })}
                    </div>
                    <h3 className="mt-1 text-xl font-semibold text-zinc-950">
                      {activeLesson.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={toggleLessonMutation.isPending}
                    onClick={() => {
                      if (!progress?.signedIn) {
                        setActionError(t("academy.workspace.error.signInToSave"));
                        return;
                      }
                      toggleLessonMutation.mutate({
                        lessonId: activeLesson.id,
                        completed: !completedLessonSet.has(activeLesson.id),
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 ${completedLessonSet.has(activeLesson.id)
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {toggleLessonMutation.isPending
                      ? t("common.action.saving")
                      : completedLessonSet.has(activeLesson.id)
                        ? t("academy.workspace.lesson.completed")
                        : t("academy.workspace.lesson.markCompleted")}
                  </button>
                </div>

                {actionError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {actionError}
                    </span>
                    {!progress?.signedIn && (
                      <Link
                        href={`/auth?next=/academy/${course.slug}`}
                        className="rounded border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-900 hover:bg-red-100"
                      >
                        {t("academy.workspace.progress.signInNow")}
                      </Link>
                    )}
                  </div>
                )}

                {/* 1-4 Core Foundations */}
                <div className="grid gap-4 md:grid-cols-2 text-xs leading-relaxed">
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
                    <div className="font-semibold text-zinc-950">{t("academy.workspace.lesson.section.whatWeLearn")}</div>
                    <p className="text-zinc-700">{activeLesson.whatWeLearn}</p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
                    <div className="font-semibold text-zinc-950">{t("academy.workspace.lesson.section.whyNeeded")}</div>
                    <p className="text-zinc-700">{activeLesson.whyNeeded}</p>
                  </div>
                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-1.5">
                    <div className="font-semibold text-blue-950">{t("academy.workspace.lesson.section.definition")}</div>
                    <p className="text-blue-900">{activeLesson.simpleDefinition}</p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-1.5">
                    <div className="font-semibold text-zinc-950">
                      {t("academy.workspace.lesson.section.explanation")}
                    </div>
                    <p className="text-zinc-700">{activeLesson.easyExplanation}</p>
                  </div>
                </div>

                {/* 5-6 Analogies */}
                <div className="grid gap-4 md:grid-cols-2 text-xs leading-relaxed">
                  <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
                    <div className="font-semibold text-amber-950">
                      {t("academy.workspace.lesson.section.realLifeExample")}
                    </div>
                    <p className="text-amber-900">{activeLesson.nonTechnicalExample}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
                    <div className="font-semibold text-emerald-950">
                      {t("academy.workspace.lesson.section.web3Example")}
                    </div>
                    <p className="text-emerald-900">{activeLesson.web3Example}</p>
                  </div>
                </div>

                {/* 7-8 Syntax & Working Code */}
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-semibold text-zinc-950 mb-1.5">
                      {t("academy.workspace.lesson.section.syntax")}
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-950 p-3.5 font-mono text-xs text-zinc-100">
                      <code>{activeLesson.syntax}</code>
                    </pre>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-zinc-950 mb-1.5">
                      {t("academy.workspace.lesson.section.workingCode")}
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs text-emerald-200">
                      <code>{activeLesson.workingCode}</code>
                    </pre>
                  </div>
                </div>

                {/* 9-11 Breakdown, Mistakes, Real-World Apps */}
                <div className="space-y-4 text-xs">
                  <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-2">
                    <div className="font-semibold text-zinc-950">{t("academy.workspace.lesson.section.lineByLine")}</div>
                    <ol className="list-decimal pl-5 space-y-1 text-zinc-700">
                      {activeLesson.lineByLine.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-red-200 bg-red-50/40 p-4 space-y-2">
                      <div className="font-semibold text-red-950 flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {t("academy.workspace.lesson.section.mistakes")}
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-red-900">
                        {activeLesson.commonMistakes.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                      <div className="font-semibold text-zinc-950 flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-blue-700" />
                        {t("academy.workspace.lesson.section.applications")}
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-zinc-700">
                        {activeLesson.realWorldApps.map((app, i) => (
                          <li key={i}>{app}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 12. 3 Inline Lesson Knowledge Checks (Distinct from 50-Question Assessment) */}
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-4">
                  <div>
                    <div className="font-semibold text-xs text-zinc-950 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                      {t("academy.workspace.lesson.section.quickCheck")}
                    </div>
                  </div>
                  <div className="space-y-4">
                    {activeLesson.knowledgeChecks.map((check, cIdx) => {
                      const checkKey = `${activeLesson.id}-c${cIdx}`;
                      const picked = inlineLessonAnswers[checkKey];
                      const correct = picked === check.correctIndex;
                      return (
                        <div
                          key={checkKey}
                          className="rounded-md border border-zinc-200 bg-white p-3.5 space-y-2 text-xs"
                        >
                          <div className="font-medium text-zinc-900">
                            {t("academy.workspace.lesson.checkQuestion", {
                              number: cIdx + 1,
                              question: check.question,
                            })}
                          </div>
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {check.options.map((opt, optIdx) => {
                              const isSelected = picked === optIdx;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setInlineLessonAnswers((prev) => ({
                                      ...prev,
                                      [checkKey]: optIdx,
                                    }))
                                  }
                                  className={`text-left rounded border px-2.5 py-2 cursor-pointer transition-colors ${isSelected
                                    ? optIdx === check.correctIndex
                                      ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-medium"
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
                            <p
                              className={`text-[11px] pt-1 ${correct ? "text-emerald-800" : "text-red-800"
                                }`}
                            >
                              {rich(
                                correct
                                  ? "academy.workspace.lesson.checkCorrect"
                                  : "academy.workspace.lesson.checkReview",
                                { b: (chunks) => <strong>{chunks}</strong> },
                                { explanation: check.explanation }
                              )}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Lesson Footer Navigation & Mark Completed */}
                {(() => {
                  const flatLessons = course.modules.flatMap((m) =>
                    (m.detailedLessons ?? []).map((l) => ({ moduleId: m.id, lesson: l }))
                  );
                  const flatIdx = flatLessons.findIndex((item) => item.lesson.id === activeLesson.id);
                  const prevItem = flatIdx > 0 ? flatLessons[flatIdx - 1] : null;
                  const nextItem =
                    flatIdx >= 0 && flatIdx < flatLessons.length - 1 ? flatLessons[flatIdx + 1] : null;
                  const isCompleted = completedLessonSet.has(activeLesson.id);

                  return (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
                      <button
                        type="button"
                        disabled={!prevItem}
                        onClick={() => {
                          if (!prevItem) return;
                          setSelectedModuleId(prevItem.moduleId);
                          setSelectedLessonId(prevItem.lesson.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {t("academy.workspace.lesson.previous")}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={toggleLessonMutation.isPending}
                          onClick={() => {
                            if (!progress?.signedIn) {
                              setActionError(t("academy.workspace.error.signInToSave"));
                              return;
                            }
                            if (!isCompleted) {
                              toggleLessonMutation.mutate({
                                lessonId: activeLesson.id,
                                completed: true,
                              });
                            }
                            if (nextItem) {
                              setSelectedModuleId(nextItem.moduleId);
                              setSelectedLessonId(nextItem.lesson.id);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isCompleted
                            ? nextItem
                              ? t("academy.workspace.lesson.completedNext")
                              : t("academy.workspace.lesson.completed")
                            : nextItem
                              ? t("academy.workspace.lesson.markCompletedNext")
                              : t("academy.workspace.lesson.markCompleted")}
                          {nextItem && <ArrowRight className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </Card>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 50-QUESTION SERVER-GRADED THEORY ASSESSMENT */}
      {activeTab === "theory" && (
        <div className="space-y-4">
          <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-zinc-950">
                  {t("academy.workspace.theory.title")}
                </span>
                <Badge tone="blue">
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  {t("academy.workspace.theory.integrity")}
                </Badge>
              </div>
              <p className="text-xs text-zinc-600">
                {t("academy.workspace.theory.intro")}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "easy", "medium", "hard"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTheoryDifficultyFilter(tier)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${theoryDifficultyFilter === tier
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                >
                  {t(THEORY_FILTER_LABELS[tier], {
                    count:
                      tier === "all"
                        ? publicTheoryQuestions.length
                        : publicTheoryQuestions.filter((q) => q.difficulty === tier).length,
                  })}
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            {filteredTheoryQuestions.map((q) => {
              const submittedFeedback = progress?.theoryFeedback?.[q.id];
              const currentDraft = theoryDrafts[q.id] ?? submittedFeedback?.submittedAnswer ?? "";

              return (
                <Card key={q.id} className="p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500">
                        {t("academy.workspace.theory.questionNumber", { number: q.number })}
                      </span>
                      <Badge
                        tone={
                          q.difficulty === "easy"
                            ? "green"
                            : q.difficulty === "medium"
                              ? "amber"
                              : "red"
                        }
                      >
                        {t(THEORY_DIFFICULTY_LABELS[q.difficulty])}
                      </Badge>
                      <Badge tone="blue">{t(FORMAT_LABELS[q.format])}</Badge>
                    </div>
                    {submittedFeedback && (
                      <Badge tone={submittedFeedback.correct ? "green" : "red"}>
                        {submittedFeedback.correct
                          ? t("academy.workspace.theory.verifiedCorrect")
                          : t("academy.workspace.theory.needsReview")}
                      </Badge>
                    )}
                  </div>

                  <p
                    className="select-none text-sm font-medium text-zinc-950"
                    onCopyCapture={(e) => e.preventDefault()}
                    onCutCapture={(e) => e.preventDefault()}
                    onContextMenuCapture={(e) => e.preventDefault()}
                  >
                    {q.prompt}
                  </p>

                  {q.codeSnippet && (
                    <pre
                      className="select-none overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-950 p-3.5 font-mono text-xs text-zinc-100"
                      onCopyCapture={(e) => e.preventDefault()}
                      onCutCapture={(e) => e.preventDefault()}
                      onContextMenuCapture={(e) => e.preventDefault()}
                    >
                      <code>{q.codeSnippet}</code>
                    </pre>
                  )}

                  {q.options && q.options.length > 0 ? (
                    <div
                      className="grid gap-2 sm:grid-cols-2 select-none"
                      onCopyCapture={(e) => e.preventDefault()}
                      onContextMenuCapture={(e) => e.preventDefault()}
                    >
                      {q.options.map((opt) => {
                        const selected = currentDraft === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setTheoryDrafts((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className={`text-left rounded-md border px-3 py-2.5 text-xs cursor-pointer transition-colors ${selected
                              ? "border-blue-600 bg-blue-50 text-blue-950 font-medium"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                              }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={currentDraft}
                      onChange={(e) =>
                        setTheoryDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      onPaste={(e) => e.preventDefault()}
                      onDrop={(e) => e.preventDefault()}
                      onContextMenu={(e) => e.preventDefault()}
                      placeholder={t("academy.workspace.theory.answerPlaceholder")}
                      className="w-full max-w-md rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-600 focus:outline-none"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={
                        submitTheoryMutation.isPending || currentDraft.trim().length === 0
                      }
                      onClick={() =>
                        submitTheoryMutation.mutate({
                          questionId: q.id,
                          answer: currentDraft,
                        })
                      }
                      className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      {submittedFeedback
                        ? t("academy.workspace.theory.resubmit")
                        : t("academy.workspace.theory.submit")}
                    </button>
                    {!submittedFeedback && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                        <Lock className="h-3 w-3" /> {t("academy.workspace.theory.solutionHidden")}
                      </span>
                    )}
                  </div>

                  {submittedFeedback && (
                    <div
                      className={`rounded-lg border p-4 space-y-2 text-xs ${submittedFeedback.correct
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                        : "border-red-200 bg-red-50/70 text-red-950"
                        }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {submittedFeedback.correct ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                            {t("academy.workspace.theory.correctAnswer", {
                              answer: submittedFeedback.correctAnswer,
                            })}
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-red-700" />
                            {t("academy.workspace.theory.incorrectAnswer", {
                              answer: submittedFeedback.correctAnswer,
                            })}
                          </>
                        )}
                      </div>
                      <p>
                        {rich(
                          "academy.workspace.theory.explanation",
                          { b: (chunks) => <strong>{chunks}</strong> },
                          { text: submittedFeedback.explanation }
                        )}
                      </p>
                      <p>
                        {rich(
                          "academy.workspace.theory.realWorldExample",
                          { b: (chunks) => <strong>{chunks}</strong> },
                          { text: submittedFeedback.realWorldExample }
                        )}
                      </p>
                      <p>
                        {rich(
                          "academy.workspace.theory.whyOthersIncorrect",
                          { b: (chunks) => <strong>{chunks}</strong> },
                          { text: submittedFeedback.whyOthersIncorrect }
                        )}
                      </p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: 50 CODING CHALLENGES IN SOLVEDECK */}
      {activeTab === "challenges" && (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="text-sm font-semibold text-zinc-950">
              {t("academy.workspace.challenges.title")}
            </div>
            <p className="mt-1 text-xs text-zinc-600">
              {t("academy.workspace.challenges.intro")}
            </p>
          </Card>

          <div className="space-y-4">
            {CHALLENGE_TIER_MAP.map((group) => {
              const groupPassed = group.slugs.filter((s) => passedChallengeSet.has(s)).length;
              return (
                <Card key={group.title} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950">{t(group.title)}</h3>
                      <Badge tone={group.tone}>{t(group.difficultyLabel)}</Badge>
                    </div>
                    <span className="font-mono text-xs text-zinc-600">
                      {t("academy.workspace.challenges.verified", {
                        passed: groupPassed,
                        total: group.slugs.length,
                      })}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {group.slugs.map((slug) => {
                      const passed = passedChallengeSet.has(slug);
                      return (
                        <Link
                          key={slug}
                          href={`/workspace/${slug}`}
                          className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-xs transition-colors ${passed
                            ? "border-emerald-300 bg-emerald-50/70 text-emerald-950"
                            : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                            }`}
                        >
                          <span className="flex items-center gap-2 font-mono truncate">
                            {passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                            ) : (
                              <Code2 className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                            )}
                            <span className="truncate">{slug}</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        </Link>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: 4 GUIDED MINI PROJECTS */}
      {activeTab === "projects" && activeProject && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            {(course.guidedProjects ?? []).map((proj) => {
              const status = progress?.projects.find((p) => p.projectId === proj.id);
              const selected = proj.id === activeProject.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`text-left rounded-lg border p-3.5 text-xs cursor-pointer transition-colors ${selected
                    ? "border-blue-600 bg-blue-50/70 text-zinc-950"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-blue-700">
                      {t("academy.workspace.project.number", { number: proj.number })}
                    </span>
                    {status?.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                    )}
                  </div>
                  <div className="mt-1 font-semibold">{proj.title}</div>
                </button>
              );
            })}
          </div>

          <Card className="p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div>
                <div className="font-mono text-[11px] text-blue-700">
                  {t("academy.workspace.project.position", {
                    number: activeProject.number,
                    total: projectsTotal,
                  })}
                </div>
                <h3 className="text-xl font-semibold text-zinc-950 mt-0.5">
                  {activeProject.title}
                </h3>
                <p className="text-xs text-zinc-600 mt-1">{activeProject.summary}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                {progress?.projects.find((p) => p.projectId === activeProject.id)?.completed ? (
                  <Badge tone="green">
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    {t("academy.workspace.project.validated")}
                  </Badge>
                ) : (
                  <Badge tone="amber">{t("academy.workspace.project.passToValidate")}</Badge>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {activeProject.requiredChallengeSlugs.map((slug) => (
                    <Link
                      key={slug}
                      href={`/workspace/${slug}`}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] ${passedChallengeSet.has(slug)
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100"
                        }`}
                    >
                      {passedChallengeSet.has(slug) && <CheckCircle2 className="h-3 w-3" />}
                      {slug}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                <div className="font-semibold text-zinc-950">{t("academy.workspace.project.problemStatement")}</div>
                <p className="text-zinc-700 leading-relaxed">{activeProject.problemStatement}</p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                <div className="font-semibold text-zinc-950">{t("academy.workspace.project.learningObjectives")}</div>
                <ul className="list-disc pl-4 space-y-1 text-zinc-700">
                  {activeProject.learningObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-2 text-xs">
              <div className="font-semibold text-zinc-950">{t("academy.workspace.project.architecture")}</div>
              <ul className="list-disc pl-4 space-y-1 text-zinc-700">
                {activeProject.architecture.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-zinc-950">
                {t("academy.workspace.project.buildSteps")}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {activeProject.stepByStep.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 space-y-2 text-xs"
                  >
                    <div className="font-semibold text-zinc-950">
                      {t("academy.workspace.project.step", { number: s.step, title: s.title })}
                    </div>
                    <p className="text-zinc-700">{s.detail}</p>
                    {s.code && (
                      <pre className="overflow-x-auto rounded border border-zinc-200 bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-100">
                        <code>{s.code}</code>
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-zinc-950 mb-1.5">
                {t("academy.workspace.project.referenceContract")}
              </div>
              <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs text-emerald-200">
                <code>{activeProject.completeSourceCode}</code>
              </pre>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-2">
                <div className="font-semibold text-zinc-950">{t("academy.workspace.project.functionExplanations")}</div>
                <ul className="space-y-2 text-zinc-700">
                  {activeProject.functionExplanations.map((fn) => (
                    <li key={fn.signature}>
                      <code className="font-mono text-blue-800 font-semibold">{fn.signature}</code>
                      <div>{fn.explanation}</div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-2">
                <div className="font-semibold text-zinc-950">{t("academy.workspace.project.testCases")}</div>
                <ul className="space-y-2 text-zinc-700">
                  {activeProject.testCases.map((tc) => (
                    <li key={tc.name}>
                      <strong>{tc.name}:</strong> {tc.assertion}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                <div className="font-semibold text-zinc-950">{t("academy.workspace.project.deployment")}</div>
                <ol className="list-decimal pl-4 space-y-1 text-zinc-700">
                  {activeProject.deploymentInstructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/40 p-4 space-y-2">
                <div className="font-semibold text-red-950">{t("academy.workspace.project.security")}</div>
                <ul className="list-disc pl-4 space-y-1 text-red-900">
                  {activeProject.securityConsiderations.map((sec, i) => (
                    <li key={i}>{sec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
