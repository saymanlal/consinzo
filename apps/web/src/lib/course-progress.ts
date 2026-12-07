/**
 * Which lessons a reader has finished, kept in the browser. It is a reading bookmark, not a
 * score: verified progress still comes only from challenges checked on the server.
 */
const KEY = "consinzo:course-progress";

type ProgressMap = Record<string, string[]>;

function readAll(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" ? (parsed as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function lessonKey(moduleId: string, step: number | "quiz"): string {
  return `${moduleId}:${step}`;
}

export function readCourseProgress(slug: string): Set<string> {
  const list = readAll()[slug];
  return new Set(Array.isArray(list) ? list : []);
}

export function readAllCourseProgress(): Record<string, number> {
  return Object.fromEntries(
    Object.entries(readAll()).map(([slug, list]) => [slug, Array.isArray(list) ? list.length : 0])
  );
}

export function saveCourseProgress(slug: string, done: ReadonlySet<string>): void {
  try {
    const all = readAll();
    all[slug] = [...done];
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: progress simply lasts for this visit */
  }
}
