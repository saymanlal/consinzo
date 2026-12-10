import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ACADEMY_COURSES, getAcademyCourseBySlug } from "./academy";
import { getAcademyCourseWithPractice } from "./academy-practice";
import {
  THEORY_PASS_THRESHOLD,
  collectCourseValidLessonIds,
  computeAcademyProgressSnapshot,
  getCertificateByCredentialId,
  getCourseCertificate,
  getUserCourseSummaries,
  submitAcademyTheoryAnswer,
  toggleAcademyLessonCompletion,
} from "./academy-progress";
import { getAchievementMeta } from "./achievements";
import { getCertificateTheme } from "./certificate-themes";
import { getPublishedChallenges } from "./challenges";
import {
  COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS,
  COMPLETE_SOLIDITY_1_LESSONS,
  COMPLETE_SOLIDITY_1_PROJECTS,
} from "./courses/complete-solidity-1/curriculum";
import {
  getPublicTheoryQuestions,
  getTheoryQuestionStats,
  gradeTheoryAnswer,
} from "./courses/complete-solidity-1/theory-bank";
import { writeDb, readDb } from "./store";

const originalDataDir = process.env.CONSINZO_DATA_DIR;
const tempDirs: string[] = [];

afterEach(() => {
  if (originalDataDir === undefined) {
    delete process.env.CONSINZO_DATA_DIR;
  } else {
    process.env.CONSINZO_DATA_DIR = originalDataDir;
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function setupTempUserDb(userId: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-cs1-test-"));
  tempDirs.push(dir);
  process.env.CONSINZO_DATA_DIR = dir;
  const db = readDb();
  db.users.push({
    id: userId,
    username: "tester_sol",
    email: "tester@consinzo.local",
    displayName: "Solidity Tester",
    roles: ["developer"],
    bio: "",
    city: "",
    country: "",
    githubUrl: "",
    websiteUrl: "",
    xUrl: "",
    linkedinUrl: "",
    avatarUrl: "",
    handleExtension: ".eth",
    passwordHash: "hash",
    totalPoints: 0,
    challengesCompleted: 0,
    securityMissionsCompleted: 0,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
}

describe("Complete Solidity - 1 Academy Course Integration", () => {
  it("registers Complete Solidity - 1 under Language Academies alongside Solidity Engineering Academy without modifying existing courses", () => {
    const languageCourses = ACADEMY_COURSES.filter((c) => c.trackType === "language");
    const languageSlugs = languageCourses.map((c) => c.slug);
    expect(languageSlugs.slice(0, 2)).toEqual([
      "solidity-engineering-academy",
      "complete-solidity-1",
    ]);
    expect(languageSlugs.slice(2)).toEqual([
      "complete-solidity-2",
      "complete-move",
      "complete-rust",
      "complete-vyper",
      "complete-cairo",
      "complete-typescript-near",
    ]);

    const course = getAcademyCourseBySlug("complete-solidity-1");
    expect(course).toBeDefined();
    expect(course?.title).toBe("Complete Solidity – 1");
    expect(course?.ecosystemId).toBe("ethereum-evm");
    expect(course?.language).toBe("Solidity");
    expect(course?.difficulty).toBe("Absolute Beginner → Beginner");
    expect(course?.prerequisites).toEqual(["programming-from-zero"]);
    expect(course?.modules.length).toBe(8);
  });

  it("contains 8 prerequisite modules with exact lesson distribution (15, 15, 15, 12, 12, 10, 10, 5 = 94 lessons) and full 12-part teaching content", () => {
    const course = getAcademyCourseBySlug("complete-solidity-1")!;
    const counts = course.modules.map((m) => m.detailedLessons?.length ?? 0);
    expect(counts).toEqual([15, 15, 15, 12, 12, 10, 10, 5]);
    expect(COMPLETE_SOLIDITY_1_LESSONS.length).toBe(94);

    for (const lesson of COMPLETE_SOLIDITY_1_LESSONS) {
      expect(lesson.whatWeLearn.length).toBeGreaterThan(10);
      expect(lesson.whyNeeded.length).toBeGreaterThan(10);
      expect(lesson.simpleDefinition.length).toBeGreaterThan(10);
      expect(lesson.easyExplanation.length).toBeGreaterThan(10);
      expect(lesson.nonTechnicalExample.length).toBeGreaterThan(10);
      expect(lesson.web3Example.length).toBeGreaterThan(10);
      expect(lesson.syntax.length).toBeGreaterThan(3);
      expect(lesson.workingCode).toContain("pragma solidity ^0.8.28;");
      expect(lesson.lineByLine.length).toBeGreaterThanOrEqual(1);
      expect(lesson.commonMistakes.length).toBeGreaterThanOrEqual(1);
      expect(lesson.realWorldApps.length).toBeGreaterThanOrEqual(1);
      expect(lesson.knowledgeChecks.length).toBe(3);
    }
  });

  it("maintains exactly 50 original theory questions (20 Easy, 20 Medium, 10 Hard across all 7 formats) without leaking answers publicly", () => {
    const stats = getTheoryQuestionStats();
    expect(stats.total).toBe(50);
    expect(stats.byDifficulty).toEqual({ easy: 20, medium: 20, hard: 10 });

    const pub = getPublicTheoryQuestions();
    expect(pub.length).toBe(50);

    const formats = new Set(pub.map((q) => q.format));
    expect(formats).toEqual(
      new Set([
        "mcq",
        "true-false",
        "fill-blank",
        "predict-output",
        "find-error",
        "explain-concept",
        "real-world-scenario",
      ])
    );

    for (const q of pub) {
      expect("correctAnswer" in q).toBe(false);
      expect("explanation" in q).toBe(false);
      expect("realWorldExample" in q).toBe(false);
      expect("whyOthersIncorrect" in q).toBe(false);
      if (q.format !== "fill-blank" && q.format !== "true-false") {
        expect(q.options?.length).toBe(4);
      }
    }

    // Grading reveals explanation only on server evaluation
    const wrongResult = gradeTheoryAnswer("cs1-q03", "import");
    expect(wrongResult?.correct).toBe(false);
    expect(wrongResult?.correctAnswer).toBe("pragma");
    expect(wrongResult?.explanation.length).toBeGreaterThan(10);

    const rightResult = gradeTheoryAnswer("cs1-q03", "  PRAGMA ");
    expect(rightResult?.correct).toBe(true);
  });

  it("integrates exactly 50 published SolveDeck Solidity challenges (15 Easy, 5 Advanced Beginner, 20 Medium, 10 Hard)", () => {
    const course = getAcademyCourseBySlug("complete-solidity-1")!;
    const moduleChallengeSlugs = course.modules.flatMap((m) => m.challengeSlugs);
    expect(moduleChallengeSlugs.length).toBe(50);
    expect(new Set(moduleChallengeSlugs).size).toBe(50);
    expect(moduleChallengeSlugs).toEqual([...COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS]);

    const allChallenges = new Map(getPublishedChallenges().map((c) => [c.slug, c]));
    let easy = 0;
    let advBeginner = 0;
    let medium = 0;
    let hard = 0;

    for (const slug of moduleChallengeSlugs) {
      const ch = allChallenges.get(slug);
      expect(ch, `Missing SolveDeck challenge ${slug}`).toBeDefined();
      expect(ch?.ecosystem).toBe("ethereum-evm");
      expect(ch?.language).toBe("Solidity");
      expect(ch?.toolchain.version).toBe("0.8.28");
      if (ch?.difficulty === "easy") easy += 1;
      else if (ch?.difficulty === "beginner" && ch.tags.includes("advanced-beginner")) advBeginner += 1;
      else if (ch?.difficulty === "intermediate") medium += 1;
      else if (ch?.difficulty === "hard") hard += 1;
    }

    expect({ easy, advBeginner, medium, hard }).toEqual({
      easy: 15,
      advBeginner: 5,
      medium: 20,
      hard: 10,
    });
  });

  it("defines all 4 guided mini projects linked to SolveDeck verification challenges", () => {
    expect(COMPLETE_SOLIDITY_1_PROJECTS.map((p) => p.title)).toEqual([
      "Student Registration System",
      "Decentralized Voting System",
      "Certificate Verification System",
      "Simple Crowdfunding System",
    ]);

    const allSet = new Set(COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS);
    for (const proj of COMPLETE_SOLIDITY_1_PROJECTS) {
      expect(proj.problemStatement.length).toBeGreaterThan(20);
      expect(proj.architecture.length).toBeGreaterThanOrEqual(3);
      expect(proj.learningObjectives.length).toBeGreaterThanOrEqual(3);
      expect(proj.stepByStep.length).toBeGreaterThanOrEqual(3);
      expect(proj.completeSourceCode).toContain("pragma solidity ^0.8.28;");
      expect(proj.functionExplanations.length).toBeGreaterThanOrEqual(3);
      expect(proj.testCases.length).toBeGreaterThanOrEqual(2);
      expect(proj.deploymentInstructions.length).toBeGreaterThanOrEqual(3);
      expect(proj.securityConsiderations.length).toBeGreaterThanOrEqual(2);
      expect(proj.requiredChallengeSlugs.length).toBeGreaterThanOrEqual(1);
      for (const reqSlug of proj.requiredChallengeSlugs) {
        expect(allSet.has(reqSlug)).toBe(true);
      }
    }
  });

  it("enforces strict server-verified 4-part completion gate and persists lesson & theory progress", async () => {
    const course = getAcademyCourseBySlug("complete-solidity-1")!;
    const allLessons = Array.from(collectCourseValidLessonIds(course));
    expect(allLessons.length).toBe(94);

    // Passing 49/50 challenges + all lessons + all theory STILL does not mark courseCompletedVerified
    const allTheoryCorrect: Record<
      string,
      { questionId: string; submittedAnswer: string; correct: boolean; answeredAt: string }
    > = {};
    for (const q of getPublicTheoryQuestions()) {
      allTheoryCorrect[q.id] = {
        questionId: q.id,
        submittedAnswer: "x",
        correct: true,
        answeredAt: new Date().toISOString(),
      };
    }

    const partialSnap = computeAcademyProgressSnapshot({
      course,
      signedIn: true,
      passedChallengeSlugs: new Set(COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS.slice(0, 49)),
      record: {
        completedLessonIds: allLessons,
        theoryAnswers: allTheoryCorrect,
      },
    });
    expect(partialSnap.lessonsCompletedCount).toBe(94);
    expect(partialSnap.theoryPassed).toBe(true);
    expect(partialSnap.challengesPassedCount).toBe(49);
    expect(partialSnap.courseCompletedVerified).toBe(false);

    // Passing all 50/50 challenges completes projects and unlocks verified course completion
    const fullSnap = computeAcademyProgressSnapshot({
      course,
      signedIn: true,
      passedChallengeSlugs: new Set(COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS),
      record: {
        completedLessonIds: allLessons,
        theoryAnswers: allTheoryCorrect,
      },
    });
    expect(fullSnap.projectsCompletedCount).toBe(4);
    expect(fullSnap.modulesCompletedCount).toBe(8);
    expect(fullSnap.theoryCorrectCount).toBe(50);
    expect(fullSnap.theoryPassThreshold).toBe(THEORY_PASS_THRESHOLD);
    expect(fullSnap.courseCompletedVerified).toBe(true);
    expect(fullSnap.overallProgressPercent).toBe(100);

    // Persistence round-trip via local DB adapter
    const userId = "cs1-user-1";
    setupTempUserDb(userId);
    const lessonSnap = await toggleAcademyLessonCompletion({
      userId,
      courseSlug: "complete-solidity-1",
      lessonId: "m1-l1",
      completed: true,
    });
    expect(lessonSnap.completedLessonIds).toEqual(["m1-l1"]);

    const { snapshot: afterTheory, graded } = await submitAcademyTheoryAnswer({
      userId,
      courseSlug: "complete-solidity-1",
      questionId: "cs1-q09",
      answer: "sender",
    });
    expect(graded.correct).toBe(true);
    expect(afterTheory.theoryCorrectCount).toBe(1);
    expect(afterTheory.theoryFeedback["cs1-q09"]?.explanation).toContain("msg.sender");
  });

  it("marks No Code completion and issues a No Code certificate + badge when all lessons pass while coding challenges remain", async () => {
    const userId = "nocode-user-1";
    setupTempUserDb(userId);
    const baseCourse = getAcademyCourseWithPractice("complete-base")!;
    const lessonIds = Array.from(collectCourseValidLessonIds(baseCourse));
    expect(lessonIds.length).toBeGreaterThan(0);

    for (const id of lessonIds) {
      await toggleAcademyLessonCompletion({
        userId,
        courseSlug: "complete-base",
        lessonId: id,
        completed: true,
      });
    }

    const dbBeforeCode = readDb();
    const summariesBeforeCode = await getUserCourseSummaries(userId);
    const baseSummary = summariesBeforeCode.find((s) => s.slug === "complete-base");
    expect(baseSummary).toBeDefined();
    expect(baseSummary?.completed).toBe(true);
    expect(baseSummary?.completionMode).toBe("no_code");
    expect(baseSummary?.certificateId).toMatch(/^CZ-/);

    const certNoCode = await getCourseCertificate(
      { id: userId, username: "tester_sol", displayName: "Solidity Tester" },
      "complete-base"
    );
    expect(certNoCode).not.toBeNull();
    expect(certNoCode?.completionMode).toBe("no_code");
    expect(certNoCode?.challengesPassed).toBe(0);
    expect(certNoCode?.badgeId).toBe("cert-nc:complete-base");

    // Credential lookup resolves directly by credential ID without username or slug in URL
    const byCredId = await getCertificateByCredentialId(certNoCode!.certificateId);
    expect(byCredId?.courseSlug).toBe("complete-base");
    expect(byCredId?.userId).toBe(userId);
    expect(byCredId?.badgeId).toBe("cert-nc:complete-base");

    const baseTheme = getCertificateTheme("complete-base");
    expect(baseTheme.trackLabel).toBe("BASE ECOSYSTEM");
    expect(baseTheme.logoDataUri).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(baseTheme.signatureDataUri).toMatch(/^data:image\/png;base64,/);

    const uniqueBadgeMeta = getAchievementMeta("cert-nc:complete-base");
    expect(uniqueBadgeMeta.code).toBe("CZ-BASE-NC");
    expect(uniqueBadgeMeta.title).toContain("Complete Base");

    const dbWithBadge = readDb();
    const earnedIds = dbWithBadge.achievements
      .filter((a) => a.userId === userId)
      .map((a) => a.achievementId);
    expect(earnedIds).toContain("course-concepts");
    expect(earnedIds).toContain("cert-nc:complete-base");
    expect(earnedIds).not.toContain("course-graduate");

    // Passing all attached coding challenges upgrades the completion & certificate from No Code -> With Code
    const challengeSlugs = Array.from(
      new Set(baseCourse.modules.flatMap((m) => m.challengeSlugs))
    );
    if (challengeSlugs.length > 0) {
      for (const slug of challengeSlugs) {
        dbBeforeCode.unlocks.push({
          userId,
          challengeSlug: slug,
          passed: true,
          attempts: 1,
          bestScore: 100,
          solutionUnlocked: true,
          unlockedAt: new Date().toISOString(),
        });
      }
      writeDb({
        ...readDb(),
        unlocks: dbBeforeCode.unlocks,
      });

      const summariesAfterCode = await getUserCourseSummaries(userId);
      const upgradedSummary = summariesAfterCode.find((s) => s.slug === "complete-base");
      expect(upgradedSummary?.completionMode).toBe("verified_with_code");

      const certWithCode = await getCourseCertificate(
        { id: userId, username: "tester_sol", displayName: "Solidity Tester" },
        "complete-base"
      );
      expect(certWithCode?.completionMode).toBe("with_code");
      expect(certWithCode?.challengesPassed).toBe(challengeSlugs.length);
      expect(certWithCode?.badgeId).toBe("cert:complete-base");
      const earnedUpgraded = readDb()
        .achievements.filter((a) => a.userId === userId)
        .map((a) => a.achievementId);
      expect(earnedUpgraded).toContain("cert:complete-base");
      expect(earnedUpgraded).toContain("course-graduate");
    }
  });
});
