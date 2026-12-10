import { ConsinzoError } from "@consinzo/shared";
import crypto from "node:crypto";
import { getAcademyCourseBySlug as getStaticAcademyCourseBySlug } from "./academy";
import type { AcademyCourse } from "./academy";
import { courseCredentialBadgeId } from "./certificate-themes";
import {
  getAcademyCoursesWithPractice,
  getAcademyCourseWithPractice as getAcademyCourseBySlug,
} from "./academy-practice";
import {
  getTheoryQuestionsCount,
  gradeTheoryAnswer,
  type GradedTheoryResult,
} from "./courses/complete-solidity-1/theory-bank";
import { awardAchievements, getUserDashboardState } from "./data-adapter";
import { getServerEnv } from "./env";
import {
  readDb,
  writeDb,
  type StoredAcademyCourseProgress,
  type StoredTheorySubmissionRecord,
} from "./store";
import { getSupabaseAdminClient } from "./supabase";

export const THEORY_PASS_THRESHOLD = 35;

export interface VerifiedModuleProgress {
  moduleId: string;
  lessonsCompleted: number;
  totalLessons: number;
  challengesPassed: number;
  totalChallenges: number;
  completed: boolean;
}

export interface VerifiedProjectProgress {
  projectId: string;
  title: string;
  passedChallenges: string[];
  requiredChallenges: readonly string[];
  completed: boolean;
}

export interface TheorySubmittedFeedback {
  questionId: string;
  submittedAnswer: string;
  correct: boolean;
  answeredAt: string;
  correctAnswer: string;
  explanation: string;
  realWorldExample: string;
  whyOthersIncorrect: string;
}

export interface AcademyCourseProgressSnapshot {
  courseSlug: string;
  signedIn: boolean;
  prerequisiteSlugs: readonly string[];
  prerequisitesCompleted: boolean;
  completedLessonIds: string[];
  lessonsCompletedCount: number;
  totalLessonsCount: number;
  passedChallengeSlugs: string[];
  challengesPassedCount: number;
  totalChallengesCount: number;
  theoryAnsweredCount: number;
  theoryCorrectCount: number;
  theoryTotalCount: number;
  theoryPassThreshold: number;
  theoryPassed: boolean;
  /** Re-hydrated explanations strictly for questions the learner has already submitted on-server. */
  theoryFeedback: Record<string, TheorySubmittedFeedback>;
  modules: VerifiedModuleProgress[];
  modulesCompletedCount: number;
  totalModulesCount: number;
  projects: VerifiedProjectProgress[];
  projectsCompletedCount: number;
  totalProjectsCount: number;
  overallProgressPercent: number;
  courseCompletedVerified: boolean;
  /** True when all lessons (and theory assessment if present) are done while coding challenges remain. */
  theoryCompletedOnly: boolean;
  completionMode: "verified_with_code" | "no_code" | "in_progress";
  certificateId?: string | null;
}

export function getCourseLessonIdsForModule(course: AcademyCourse, moduleId: string): string[] {
  const mod = course.modules.find((m) => m.id === moduleId);
  if (!mod) return [];
  if (mod.detailedLessons && mod.detailedLessons.length > 0) {
    return mod.detailedLessons.map((l) => l.id);
  }
  return mod.lessons.map((_, idx) => `${mod.id}-l${idx}`);
}

export function collectCourseValidLessonIds(course: AcademyCourse): Set<string> {
  const set = new Set<string>();
  for (const mod of course.modules) {
    for (const id of getCourseLessonIdsForModule(course, mod.id)) {
      set.add(id);
    }
  }
  return set;
}

function hydrateSubmittedTheoryFeedback(
  records: Record<string, StoredTheorySubmissionRecord>
): Record<string, TheorySubmittedFeedback> {
  const feedback: Record<string, TheorySubmittedFeedback> = {};
  for (const [questionId, rec] of Object.entries(records)) {
    const graded = gradeTheoryAnswer(questionId, rec.submittedAnswer);
    if (!graded) continue;
    feedback[questionId] = {
      questionId,
      submittedAnswer: rec.submittedAnswer,
      correct: rec.correct,
      answeredAt: rec.answeredAt,
      correctAnswer: graded.correctAnswer,
      explanation: graded.explanation,
      realWorldExample: graded.realWorldExample,
      whyOthersIncorrect: graded.whyOthersIncorrect,
    };
  }
  return feedback;
}

export function computeAcademyProgressSnapshot(params: {
  course: AcademyCourse;
  signedIn: boolean;
  passedChallengeSlugs: ReadonlySet<string>;
  record?: Pick<StoredAcademyCourseProgress, "completedLessonIds" | "theoryAnswers">;
}): AcademyCourseProgressSnapshot {
  const { course, signedIn, passedChallengeSlugs, record } = params;
  const validLessonIds = collectCourseValidLessonIds(course);
  const completedLessonSet = new Set(
    (record?.completedLessonIds ?? []).filter((id) => validLessonIds.has(id))
  );

  const courseChallengeSet = new Set(course.modules.flatMap((m) => m.challengeSlugs));
  const passedCourseChallenges = Array.from(courseChallengeSet).filter((slug) =>
    passedChallengeSlugs.has(slug)
  );

  const modules: VerifiedModuleProgress[] = course.modules.map((mod) => {
    const modLessonIds = getCourseLessonIdsForModule(course, mod.id);
    const lessonsCompleted = modLessonIds.filter((id) => completedLessonSet.has(id)).length;
    const modChallenges = Array.from(new Set(mod.challengeSlugs));
    const challengesPassed = modChallenges.filter((slug) => passedChallengeSlugs.has(slug)).length;
    const completed =
      modLessonIds.length > 0 &&
      lessonsCompleted === modLessonIds.length &&
      (modChallenges.length === 0 || challengesPassed === modChallenges.length);

    return {
      moduleId: mod.id,
      lessonsCompleted,
      totalLessons: modLessonIds.length,
      challengesPassed,
      totalChallenges: modChallenges.length,
      completed,
    };
  });

  const projects: VerifiedProjectProgress[] = (course.guidedProjects ?? []).map((proj) => {
    const passed = proj.requiredChallengeSlugs.filter((slug) => passedChallengeSlugs.has(slug));
    const completed =
      proj.requiredChallengeSlugs.length > 0 && passed.length === proj.requiredChallengeSlugs.length;
    return {
      projectId: proj.id,
      title: proj.title,
      passedChallenges: passed,
      requiredChallenges: proj.requiredChallengeSlugs,
      completed,
    };
  });

  const hasTheory = Boolean(course.hasTheoryAssessment);
  const theoryTotalCount = hasTheory ? getTheoryQuestionsCount() : 0;
  const theoryFeedback = hasTheory
    ? hydrateSubmittedTheoryFeedback(record?.theoryAnswers ?? {})
    : {};
  const theoryAnsweredCount = Object.keys(theoryFeedback).length;
  const theoryCorrectCount = Object.values(theoryFeedback).filter((r) => r.correct).length;
  const theoryPassThreshold = hasTheory ? THEORY_PASS_THRESHOLD : 0;
  const theoryPassed = !hasTheory || theoryCorrectCount >= theoryPassThreshold;

  const lessonsCompletedCount = completedLessonSet.size;
  const totalLessonsCount = validLessonIds.size;
  const challengesPassedCount = passedCourseChallenges.length;
  const totalChallengesCount = courseChallengeSet.size;
  const modulesCompletedCount = modules.filter((m) => m.completed).length;
  const totalModulesCount = modules.length;
  const projectsCompletedCount = projects.filter((p) => p.completed).length;
  const totalProjectsCount = projects.length;

  let overallProgressPercent: number;
  if (hasTheory && totalProjectsCount > 0) {
    const lessonRatio = totalLessonsCount > 0 ? lessonsCompletedCount / totalLessonsCount : 1;
    const theoryRatio = theoryTotalCount > 0 ? theoryCorrectCount / theoryTotalCount : 1;
    const challengeRatio =
      totalChallengesCount > 0 ? challengesPassedCount / totalChallengesCount : 1;
    const projectRatio = totalProjectsCount > 0 ? projectsCompletedCount / totalProjectsCount : 1;
    overallProgressPercent = Math.round(
      lessonRatio * 25 + theoryRatio * 25 + challengeRatio * 30 + projectRatio * 20
    );
  } else {
    const totalParts = totalLessonsCount + totalChallengesCount;
    const doneParts = lessonsCompletedCount + challengesPassedCount;
    overallProgressPercent = totalParts > 0 ? Math.round((doneParts / totalParts) * 100) : 0;
  }

  const prerequisitesCompleted = course.prerequisites.every((prereqSlug) => {
    const prereqCourse = getAcademyCourseBySlug(prereqSlug);
    if (!prereqCourse) return true;
    const requiredSlugs = Array.from(new Set(prereqCourse.modules.flatMap((m) => m.challengeSlugs)));
    return requiredSlugs.every((slug) => passedChallengeSlugs.has(slug));
  });

  const courseCompletedVerified =
    signedIn &&
    totalLessonsCount > 0 &&
    lessonsCompletedCount === totalLessonsCount &&
    theoryPassed &&
    challengesPassedCount === totalChallengesCount &&
    projectsCompletedCount === totalProjectsCount;

  const theoryCompletedOnly =
    signedIn &&
    totalLessonsCount > 0 &&
    lessonsCompletedCount === totalLessonsCount &&
    theoryPassed &&
    !courseCompletedVerified;

  const completionMode: "verified_with_code" | "no_code" | "in_progress" = courseCompletedVerified
    ? totalChallengesCount === 0
      ? "no_code"
      : "verified_with_code"
    : theoryCompletedOnly
      ? "no_code"
      : "in_progress";

  return {
    courseSlug: course.slug,
    signedIn,
    prerequisiteSlugs: course.prerequisites,
    prerequisitesCompleted,
    completedLessonIds: Array.from(completedLessonSet),
    lessonsCompletedCount,
    totalLessonsCount,
    passedChallengeSlugs: passedCourseChallenges,
    challengesPassedCount,
    totalChallengesCount,
    theoryAnsweredCount,
    theoryCorrectCount,
    theoryTotalCount,
    theoryPassThreshold,
    theoryPassed,
    theoryFeedback,
    modules,
    modulesCompletedCount,
    totalModulesCount,
    projects,
    projectsCompletedCount,
    totalProjectsCount,
    overallProgressPercent,
    courseCompletedVerified,
    theoryCompletedOnly,
    completionMode,
  };
}

async function readUserCourseProgressRecord(
  userId: string,
  courseSlug: string
): Promise<StoredAcademyCourseProgress | undefined> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("academy_course_progress")
      .select("user_id, course_slug, completed_lesson_ids, theory_answers, updated_at")
      .eq("user_id", userId)
      .eq("course_slug", courseSlug)
      .maybeSingle();

    if (error) {
      console.error("[academy-progress] Failed reading progress record:", error.message);
    }
    if (!data) return undefined;
    return {
      userId: String(data.user_id),
      courseSlug: String(data.course_slug),
      completedLessonIds: Array.isArray(data.completed_lesson_ids)
        ? (data.completed_lesson_ids as string[])
        : [],
      theoryAnswers:
        data.theory_answers && typeof data.theory_answers === "object"
          ? (data.theory_answers as Record<string, StoredTheorySubmissionRecord>)
          : {},
      updatedAt: String(data.updated_at ?? new Date().toISOString()),
    };
  }

  const db = readDb();
  return db.academyProgress.find(
    (entry) => entry.userId === userId && entry.courseSlug === courseSlug
  );
}

async function writeUserCourseProgressRecord(record: StoredAcademyCourseProgress): Promise<void> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("academy_course_progress").upsert(
      {
        user_id: record.userId,
        course_slug: record.courseSlug,
        completed_lesson_ids: record.completedLessonIds,
        theory_answers: record.theoryAnswers,
        updated_at: record.updatedAt,
      },
      { onConflict: "user_id,course_slug" }
    );
    if (error) {
      console.error("[academy-progress] Failed writing progress record:", error.message);
      throw new ConsinzoError(
        "INTERNAL_ERROR",
        `Unable to save lesson progress: ${error.message}`,
        500
      );
    }
    return;
  }

  const db = readDb();
  const idx = db.academyProgress.findIndex(
    (entry) => entry.userId === record.userId && entry.courseSlug === record.courseSlug
  );
  if (idx >= 0) {
    db.academyProgress[idx] = record;
  } else {
    db.academyProgress.push(record);
  }
  writeDb(db);
}

export async function getAcademyCourseProgressSnapshot(
  courseSlug: string,
  userId?: string | null
): Promise<AcademyCourseProgressSnapshot> {
  const course = getAcademyCourseBySlug(courseSlug);
  if (!course) {
    throw new ConsinzoError("NOT_FOUND", "Academy course not found.", 404);
  }

  if (!userId) {
    return computeAcademyProgressSnapshot({
      course,
      signedIn: false,
      passedChallengeSlugs: new Set<string>(),
    });
  }

  const [dashboard, record] = await Promise.all([
    getUserDashboardState(userId),
    readUserCourseProgressRecord(userId, courseSlug),
  ]);

  const snap = computeAcademyProgressSnapshot({
    course,
    signedIn: true,
    passedChallengeSlugs: new Set(
      dashboard.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug)
    ),
    record,
  });
  return {
    ...snap,
    certificateId:
      snap.courseCompletedVerified || snap.theoryCompletedOnly
        ? certificateIdFor(userId, courseSlug)
        : null,
  };
}

export async function toggleAcademyLessonCompletion(params: {
  userId: string;
  courseSlug: string;
  lessonId: string;
  completed?: boolean;
}): Promise<AcademyCourseProgressSnapshot> {
  const course = getAcademyCourseBySlug(params.courseSlug);
  if (!course) {
    throw new ConsinzoError("NOT_FOUND", "Academy course not found.", 404);
  }
  const validIds = collectCourseValidLessonIds(course);
  if (!validIds.has(params.lessonId)) {
    throw new ConsinzoError("VALIDATION_ERROR", "Unknown lesson ID for this course.", 400);
  }

  const existing = (await readUserCourseProgressRecord(params.userId, params.courseSlug)) ?? {
    userId: params.userId,
    courseSlug: params.courseSlug,
    completedLessonIds: [],
    theoryAnswers: {},
    updatedAt: new Date().toISOString(),
  };

  const set = new Set(existing.completedLessonIds);
  const nextCompleted =
    typeof params.completed === "boolean" ? params.completed : !set.has(params.lessonId);
  if (nextCompleted) {
    set.add(params.lessonId);
  } else {
    set.delete(params.lessonId);
  }

  const updated: StoredAcademyCourseProgress = {
    ...existing,
    completedLessonIds: Array.from(set),
    updatedAt: new Date().toISOString(),
  };
  await writeUserCourseProgressRecord(updated);

  const dashboard = await getUserDashboardState(params.userId);
  const snapshot = computeAcademyProgressSnapshot({
    course,
    signedIn: true,
    passedChallengeSlugs: new Set(
      dashboard.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug)
    ),
    record: updated,
  });

  if (snapshot.courseCompletedVerified || snapshot.theoryCompletedOnly) {
    await getUserCourseSummaries(params.userId).catch(() => undefined);
    snapshot.certificateId = certificateIdFor(params.userId, params.courseSlug);
  }

  return snapshot;
}

export async function submitAcademyTheoryAnswer(params: {
  userId: string;
  courseSlug: string;
  questionId: string;
  answer: string;
}): Promise<{
  snapshot: AcademyCourseProgressSnapshot;
  graded: GradedTheoryResult;
}> {
  const course = getAcademyCourseBySlug(params.courseSlug);
  if (!course || !course.hasTheoryAssessment) {
    throw new ConsinzoError("NOT_FOUND", "Theory assessment not available for this course.", 404);
  }

  const trimmed = params.answer.trim();
  if (!trimmed) {
    throw new ConsinzoError("VALIDATION_ERROR", "Please select or enter an answer first.", 400);
  }

  const graded = gradeTheoryAnswer(params.questionId, trimmed);
  if (!graded) {
    throw new ConsinzoError("VALIDATION_ERROR", "Unknown theory question ID.", 400);
  }

  const existing = (await readUserCourseProgressRecord(params.userId, params.courseSlug)) ?? {
    userId: params.userId,
    courseSlug: params.courseSlug,
    completedLessonIds: [],
    theoryAnswers: {},
    updatedAt: new Date().toISOString(),
  };

  const updated: StoredAcademyCourseProgress = {
    ...existing,
    theoryAnswers: {
      ...existing.theoryAnswers,
      [params.questionId]: {
        questionId: params.questionId,
        submittedAnswer: graded.submittedAnswer,
        correct: graded.correct,
        answeredAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
  await writeUserCourseProgressRecord(updated);

  const dashboard = await getUserDashboardState(params.userId);
  const snapshot = computeAcademyProgressSnapshot({
    course,
    signedIn: true,
    passedChallengeSlugs: new Set(
      dashboard.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug)
    ),
    record: updated,
  });

  if (snapshot.courseCompletedVerified || snapshot.theoryCompletedOnly) {
    await getUserCourseSummaries(params.userId).catch(() => undefined);
    snapshot.certificateId = certificateIdFor(params.userId, params.courseSlug);
  }

  return { snapshot, graded };
}

async function readAllUserCourseProgress(userId: string): Promise<StoredAcademyCourseProgress[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from("academy_course_progress")
      .select("user_id, course_slug, completed_lesson_ids, theory_answers, updated_at")
      .eq("user_id", userId);
    return (data ?? []).map((row) => ({
      userId: String(row.user_id),
      courseSlug: String(row.course_slug),
      completedLessonIds: Array.isArray(row.completed_lesson_ids)
        ? (row.completed_lesson_ids as string[])
        : [],
      theoryAnswers:
        row.theory_answers && typeof row.theory_answers === "object"
          ? (row.theory_answers as Record<string, StoredTheorySubmissionRecord>)
          : {},
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
    }));
  }
  return readDb().academyProgress.filter((entry) => entry.userId === userId);
}

export interface CourseSummary {
  slug: string;
  title: string;
  language: string;
  estimatedHours: number;
  progressPercent: number;
  lessonsCompleted: number;
  totalLessons: number;
  challengesPassed: number;
  totalChallenges: number;
  started: boolean;
  completed: boolean;
  completionMode: "verified_with_code" | "no_code" | "in_progress";
  /** When the last piece of the course was recorded; shown as the completion date. */
  completedAt: string | null;
  certificateId: string | null;
}

/**
 * A certificate number anyone can check: it is derived from the account and the course with
 * the server's secret, so it cannot be guessed or made up for a course that was not finished.
 */
export function certificateIdFor(userId: string, courseSlug: string): string {
  const hex = crypto
    .createHmac("sha256", getServerEnv().authSecret)
    .update(`certificate:${userId}:${courseSlug}`)
    .digest("hex")
    .slice(0, 12)
    .toUpperCase();
  return `CZ-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

const COURSE_BADGES: Array<[number, string]> = [
  [1, "course-graduate"],
  [3, "course-scholar"],
  [5, "course-master"],
];

/** Where the developer stands in every course, from server-verified records only. */
export async function getUserCourseSummaries(userId: string): Promise<CourseSummary[]> {
  const [dashboard, records] = await Promise.all([
    getUserDashboardState(userId),
    readAllUserCourseProgress(userId),
  ]);
  const passed = new Set(dashboard.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug));
  const bySlug = new Map(records.map((r) => [r.courseSlug, r]));

  const summaries = getAcademyCoursesWithPractice().map((course): CourseSummary => {
    const record = bySlug.get(course.slug);
    const snap = computeAcademyProgressSnapshot({
      course,
      signedIn: true,
      passedChallengeSlugs: passed,
      record,
    });
    const completed = snap.courseCompletedVerified || snap.theoryCompletedOnly;
    return {
      slug: course.slug,
      title: course.title,
      language: course.language,
      estimatedHours: course.estimatedHours,
      progressPercent: snap.overallProgressPercent,
      lessonsCompleted: snap.lessonsCompletedCount,
      totalLessons: snap.totalLessonsCount,
      challengesPassed: snap.challengesPassedCount,
      totalChallenges: snap.totalChallengesCount,
      started: snap.lessonsCompletedCount > 0 || snap.challengesPassedCount > 0,
      completed,
      completionMode: snap.completionMode,
      completedAt: completed ? (record?.updatedAt ?? null) : null,
      certificateId: completed ? certificateIdFor(userId, course.slug) : null,
    };
  });

  const fullCompletedCount = summaries.filter(
    (s) => s.completionMode === "verified_with_code"
  ).length;
  const anyCompletedCount = summaries.filter((s) => s.completed).length;
  const earned = new Set(dashboard.achievements.map((a) => a.achievementId));
  const due = COURSE_BADGES.filter(([n, id]) => fullCompletedCount >= n && !earned.has(id)).map(
    ([, id]) => id
  );
  if (anyCompletedCount >= 1 && !earned.has("course-concepts")) {
    due.push("course-concepts");
  }
  for (const s of summaries) {
    if (!s.completed) continue;
    const mode = s.completionMode === "no_code" ? "no_code" : "with_code";
    const uniqueBadge = courseCredentialBadgeId(s.slug, mode);
    if (!earned.has(uniqueBadge)) {
      due.push(uniqueBadge);
    }
  }
  if (due.length > 0) await awardAchievements(userId, due).catch(() => undefined);

  return summaries;
}

export interface CourseCertificate {
  certificateId: string;
  userId: string;
  badgeId: string;
  username: string;
  displayName: string;
  courseSlug: string;
  courseTitle: string;
  language: string;
  estimatedHours: number;
  lessons: number;
  challenges: number;
  challengesPassed: number;
  completionMode: "with_code" | "no_code";
  completedAt: string;
}

/** The certificate for one developer and course, or null when the course is not finished. */
export async function getCourseCertificate(
  user: { id: string; username: string; displayName: string },
  courseSlug: string
): Promise<CourseCertificate | null> {
  const course = getAcademyCourseBySlug(courseSlug);
  if (!course) return null;
  const [dashboard, record] = await Promise.all([
    getUserDashboardState(user.id),
    readUserCourseProgressRecord(user.id, courseSlug),
  ]);
  const snap = computeAcademyProgressSnapshot({
    course,
    signedIn: true,
    passedChallengeSlugs: new Set(
      dashboard.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug)
    ),
    record,
  });
  if (!snap.courseCompletedVerified && !snap.theoryCompletedOnly) return null;
  const isNoCode = snap.completionMode === "no_code";
  const completionMode = isNoCode ? "no_code" : "with_code";
  return {
    certificateId: certificateIdFor(user.id, courseSlug),
    userId: user.id,
    badgeId: courseCredentialBadgeId(courseSlug, completionMode),
    username: user.username,
    displayName: user.displayName,
    courseSlug,
    courseTitle: course.title,
    language: course.language,
    estimatedHours: course.estimatedHours,
    lessons: snap.totalLessonsCount,
    challenges: snap.totalChallengesCount,
    challengesPassed: snap.challengesPassedCount,
    completionMode,
    completedAt: record?.updatedAt ?? new Date().toISOString(),
  };
}

const CREDENTIAL_ID_RE = /^CZ-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

/** Looks up a verified certificate directly from its public credential ID (`CZ-XXXX-XXXX-XXXX`). */
export async function getCertificateByCredentialId(
  credentialId: string
): Promise<CourseCertificate | null> {
  const norm = credentialId.trim().toUpperCase();
  if (!CREDENTIAL_ID_RE.test(norm)) return null;

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: rows } = await supabase
      .from("academy_course_progress")
      .select("user_id, course_slug");
    const match = (rows ?? []).find(
      (r) => certificateIdFor(String(r.user_id), String(r.course_slug)) === norm
    );
    if (!match) return null;
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, username, display_name")
      .eq("id", String(match.user_id))
      .maybeSingle();
    if (!prof) return null;
    return getCourseCertificate(
      {
        id: String(prof.id),
        username: String(prof.username),
        displayName: String(prof.display_name ?? prof.username),
      },
      String(match.course_slug)
    );
  }

  const db = readDb();
  for (const entry of db.academyProgress) {
    if (
      certificateIdFor(entry.userId, entry.courseSlug) === norm &&
      getStaticAcademyCourseBySlug(entry.courseSlug)
    ) {
      const user = db.users.find((u) => u.id === entry.userId);
      if (!user) continue;
      return getCourseCertificate(
        { id: user.id, username: user.username, displayName: user.displayName },
        entry.courseSlug
      );
    }
  }
  return null;
}
