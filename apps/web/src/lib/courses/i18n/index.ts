import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import type { AcademyCourse } from "@/lib/academy";
import type { CourseLessonContent } from "@/lib/courses/catalog/content/types";
import { COURSE_TRANSLATION_LOADERS } from "./registry";
import type { CourseTranslation } from "./types";

export type { CourseTranslation, LessonTranslation, ModuleTranslation } from "./types";

/** The course's translation for a locale, or null when it has none (or the locale is English). */
export async function loadCourseTranslation(
  slug: string,
  locale: string | undefined
): Promise<CourseTranslation | null> {
  if (!isLocale(locale) || locale === DEFAULT_LOCALE) return null;
  const load = COURSE_TRANSLATION_LOADERS[locale]?.[slug];
  if (!load) return null;
  try {
    return (await load()).translation;
  } catch {
    return null;
  }
}

/** Slugs of the courses that have a translation in `locale`. */
export function listTranslatedCourses(locale: Locale): string[] {
  return Object.keys(COURSE_TRANSLATION_LOADERS[locale] ?? {}).sort();
}

/**
 * Course outline (title, description, module and lesson names, quizzes) in the translated
 * language. Ids, slugs, challenge links and the correct quiz answer are never changed, so
 * progress saved in one language is valid in every other.
 */
export function localizeCourse<T extends AcademyCourse>(course: T, translation: CourseTranslation | null): T {
  if (!translation) return course;
  return {
    ...course,
    title: translation.title ?? course.title,
    description: translation.description ?? course.description,
    difficulty: translation.difficulty ?? course.difficulty,
    durationLabel: translation.durationLabel ?? course.durationLabel,
    modules: course.modules.map((mod) => {
      const t = translation.modules?.[mod.id];
      if (!t) return mod;
      const options =
        t.quiz?.options && t.quiz.options.length === mod.quiz.options.length
          ? t.quiz.options
          : mod.quiz.options;
      return {
        ...mod,
        title: t.title ?? mod.title,
        summary: t.summary ?? mod.summary,
        lessons: mod.lessons.map((lesson, index) => t.lessons?.[index]?.title ?? lesson),
        quiz: {
          ...mod.quiz,
          prompt: t.quiz?.prompt ?? mod.quiz.prompt,
          options,
          explanation: t.quiz?.explanation ?? mod.quiz.explanation,
        },
      };
    }),
  };
}

/** Lesson text in the translated language. Lessons are matched by position in the module. */
export function localizeLessonContent(
  content: CourseLessonContent | null,
  translation: CourseTranslation | null
): CourseLessonContent | null {
  if (!content || !translation?.modules) return content;
  const out: Record<string, CourseLessonContent[string]> = {};
  for (const [moduleId, lessons] of Object.entries(content)) {
    const translated = translation.modules[moduleId]?.lessons;
    out[moduleId] = translated
      ? lessons.map((lesson, index) => {
          const t = translated[index];
          if (!t) return lesson;
          return {
            ...lesson,
            title: t.title ?? lesson.title,
            explain: t.explain?.length ? t.explain : lesson.explain,
            keyPoints: t.keyPoints?.length ? t.keyPoints : lesson.keyPoints,
            ...(lesson.example
              ? { example: { ...lesson.example, caption: t.exampleCaption ?? lesson.example.caption } }
              : {}),
          };
        })
      : lessons;
  }
  return out;
}

/** Convenience for list pages: every course, each in `locale` where a translation exists. */
export async function localizeCourses<T extends AcademyCourse>(
  courses: readonly T[],
  locale: string | undefined
): Promise<T[]> {
  return Promise.all(
    courses.map(async (course) => localizeCourse(course, await loadCourseTranslation(course.slug, locale)))
  );
}
