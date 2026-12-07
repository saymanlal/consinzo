import type { ChallengeManifest } from "@consinzo/challenge-spec";
import { ACADEMY_COURSES, type AcademyCourse } from "./academy";
import { getPublishedChallenges } from "./challenges";

/**
 * Hands-on work for courses that were written as lessons only. Each such course is given
 * coding challenges from its own blockchain, picked so they rise in difficulty from the
 * first module to the last, and at least one bug-hunt (security mission) where one exists.
 * Server only: it reads the challenge catalogue from disk.
 */

const DIFFICULTY_RANK: Record<string, number> = {
  beginner: 0,
  easy: 1,
  normal: 2,
  intermediate: 3,
  hard: 4,
  legend: 5,
};

/** A language course practises on every chain that uses the language. */
const LANGUAGE_ECOSYSTEMS: Record<string, readonly string[]> = {
  move: ["aptos", "sui"],
  rust: ["solana", "stellar", "cosmos"],
  cairo: ["starknet"],
};

const CHALLENGES_PER_MODULE = 2;

export interface PracticeChallenge {
  slug: string;
  title: string;
  difficulty: string;
  ecosystem: string;
  isSecurityMission: boolean;
}

function ecosystemsFor(course: AcademyCourse): readonly string[] {
  if (course.trackType === "language") {
    return LANGUAGE_ECOSYSTEMS[course.language.toLowerCase()] ?? [course.ecosystemId];
  }
  return [course.ecosystemId];
}

function needsPractice(course: AcademyCourse): boolean {
  if (course.hasTheoryAssessment || course.guidedProjects?.length) return false;
  if (course.trackType !== "language" && course.trackType !== "ecosystem") return false;
  return course.modules.every((m) => m.challengeSlugs.length === 0);
}

function pickFor(course: AcademyCourse, catalogue: readonly ChallengeManifest[]): string[][] {
  const ecosystems = ecosystemsFor(course);
  let pool = catalogue.filter((c) => ecosystems.includes(c.ecosystem));
  // A language course only practises in its own language (there is no Vyper catalogue yet).
  if (course.trackType === "language") {
    const language = course.language.toLowerCase();
    pool = pool.filter((c) => c.language.toLowerCase().includes(language));
  }
  if (pool.length === 0) return course.modules.map(() => []);

  pool = [...pool].sort(
    (a, b) =>
      (DIFFICULTY_RANK[a.difficulty] ?? 9) - (DIFFICULTY_RANK[b.difficulty] ?? 9) ||
      a.slug.localeCompare(b.slug)
  );
  const wanted = Math.min(pool.length, course.modules.length * CHALLENGES_PER_MODULE);
  const picked: ChallengeManifest[] = [];
  for (let i = 0; i < wanted; i++) {
    const candidate = pool[Math.floor((i * pool.length) / wanted)]!;
    if (!picked.includes(candidate)) picked.push(candidate);
  }
  // Every course should end with a bug to find, when the chain has one.
  if (!picked.some((c) => c.is_security_mission)) {
    const mission = pool.find((c) => c.is_security_mission && !picked.includes(c));
    if (mission && picked.length > 0) picked[picked.length - 1] = mission;
  }

  return course.modules.map((_, moduleIndex) =>
    picked
      .slice(moduleIndex * CHALLENGES_PER_MODULE, (moduleIndex + 1) * CHALLENGES_PER_MODULE)
      .map((c) => c.slug)
  );
}

let cache: { courses: AcademyCourse[]; meta: Map<string, PracticeChallenge> } | null = null;

function build() {
  // The catalogue only changes with a deploy, so production builds this once.
  if (cache && process.env.NODE_ENV === "production") return cache;
  const catalogue = getPublishedChallenges();
  const meta = new Map<string, PracticeChallenge>(
    catalogue.map((c) => [
      c.slug,
      {
        slug: c.slug,
        title: c.title,
        difficulty: c.difficulty,
        ecosystem: c.ecosystem,
        isSecurityMission: c.is_security_mission,
      },
    ])
  );
  const courses = ACADEMY_COURSES.map((course) => {
    if (!needsPractice(course)) return course;
    const perModule = pickFor(course, catalogue);
    return {
      ...course,
      modules: course.modules.map((mod, i) => ({ ...mod, challengeSlugs: perModule[i] ?? [] })),
    };
  });
  cache = { courses, meta };
  return cache;
}

/** Every course, with practice challenges filled in where the course had none. */
export function getAcademyCoursesWithPractice(): readonly AcademyCourse[] {
  return build().courses;
}

export function getAcademyCourseWithPractice(slug: string): AcademyCourse | undefined {
  return build().courses.find((c) => c.slug === slug);
}

/** Title, level and kind for each challenge a course links to. */
export function getPracticeMeta(course: AcademyCourse): Record<string, PracticeChallenge> {
  const { meta } = build();
  const out: Record<string, PracticeChallenge> = {};
  for (const slug of course.modules.flatMap((m) => m.challengeSlugs)) {
    const found = meta.get(slug);
    if (found) out[slug] = found;
  }
  return out;
}
