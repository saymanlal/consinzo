import type { Locale } from "@/i18n/config";
import type { CourseTranslation } from "./types";

type Loader = () => Promise<{ translation: CourseTranslation }>;

/**
 * Which courses are translated into which languages. To translate a course, add
 * `./<locale>/<course-slug>.ts` exporting `translation`, then list it here. Each file is
 * loaded only when that course is opened in that language.
 */
export const COURSE_TRANSLATION_LOADERS: Partial<Record<Locale, Readonly<Record<string, Loader>>>> = {
  hi: { "programming-from-zero": () => import("./hi/programming-from-zero") },
  es: { "programming-from-zero": () => import("./es/programming-from-zero") },
  fr: { "programming-from-zero": () => import("./fr/programming-from-zero") },
  de: { "programming-from-zero": () => import("./de/programming-from-zero") },
  pt: { "programming-from-zero": () => import("./pt/programming-from-zero") },
  ru: { "programming-from-zero": () => import("./ru/programming-from-zero") },
  zh: { "programming-from-zero": () => import("./zh/programming-from-zero") },
  ja: { "programming-from-zero": () => import("./ja/programming-from-zero") },
  ko: { "programming-from-zero": () => import("./ko/programming-from-zero") },
};
