import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ChallengeTranslationSchema,
  applyChallengeTranslation,
  findChallengeTranslationIssues,
} from "@consinzo/challenge-spec";
import { validateChallengeTranslations } from "@consinzo/validators";
import { LOCALE_CODES } from "@/i18n/config";
import { ACADEMY_COURSES } from "./academy";
import { getChallengeBySlug, getPublishedChallenges, listChallengeLocales } from "./challenges";
import { loadCourseLessonContent } from "./courses/catalog/content";
import {
  listTranslatedCourses,
  loadCourseTranslation,
  localizeCourse,
  localizeLessonContent,
  type CourseTranslation,
} from "./courses/i18n";

describe("challenge translations", () => {
  const [manifest] = getPublishedChallenges().filter((m) => m.hints.length >= 2);
  if (!manifest) throw new Error("expected a published challenge with hints");

  it("replaces learner-facing text and nothing that affects grading", () => {
    const translated = applyChallengeTranslation(manifest, {
      title: "शीर्षक",
      hints: [{ order: manifest.hints[1]!.order, content: "दूसरा संकेत" }],
    });
    expect(translated.title).toBe("शीर्षक");
    expect(translated.description).toBe(manifest.description);
    expect(translated.hints[0]).toEqual(manifest.hints[0]);
    expect(translated.hints[1]!.content).toBe("दूसरा संकेत");
    expect(translated.hints[1]!.title).toBe(manifest.hints[1]!.title);
    expect(translated.toolchain).toEqual(manifest.toolchain);
    expect(translated.tests).toEqual(manifest.tests);
    expect(translated.scoring).toEqual(manifest.scoring);
    expect(translated.slug).toBe(manifest.slug);
  });

  it("keeps English lists when a translation has the wrong number of items", () => {
    const stale = { learning_objectives: [...manifest.learning_objectives, "extra objective"] };
    expect(applyChallengeTranslation(manifest, stale).learning_objectives).toEqual(
      manifest.learning_objectives
    );
    expect(findChallengeTranslationIssues(manifest, stale)).toHaveLength(1);
    expect(findChallengeTranslationIssues(manifest, { hints: [{ order: 999, title: "x" }] })).toHaveLength(1);
  });

  it("rejects fields that are not translatable", () => {
    expect(ChallengeTranslationSchema.safeParse({ title: "ok" }).success).toBe(true);
    expect(ChallengeTranslationSchema.safeParse({ difficulty: "easy" }).success).toBe(false);
    expect(ChallengeTranslationSchema.safeParse({ scoring: { max_points: 1 } }).success).toBe(false);
  });

  it("serves English for English, unknown locales, and untranslated challenges", () => {
    const english = getChallengeBySlug(manifest.slug);
    for (const locale of [undefined, "en", "xx"]) {
      expect(getChallengeBySlug(manifest.slug, locale)).toEqual(english);
    }
    expect(getPublishedChallenges("en")).toEqual(getPublishedChallenges());
  });

  it("keeps the catalogue order identical in every language", () => {
    const slugs = getPublishedChallenges().map((m) => m.slug);
    for (const locale of LOCALE_CODES) {
      expect(getPublishedChallenges(locale).map((m) => m.slug)).toEqual(slugs);
    }
  });

  it("has only valid translation files in the content tree", () => {
    const root = path.resolve(__dirname, "../../../../content/challenges");
    const problems: string[] = [];
    for (const m of getPublishedChallenges()) {
      if (listChallengeLocales(m.slug).length === 0) continue;
      for (const error of validateChallengeTranslations(path.join(root, m.slug), m, LOCALE_CODES)) {
        problems.push(`${m.slug}: ${error}`);
      }
      for (const locale of listChallengeLocales(m.slug)) {
        const res = getChallengeBySlug(m.slug, locale);
        expect(res.status, `${m.slug} (${locale})`).toBe("ok");
      }
    }
    expect(problems).toEqual([]);
  });

  it("flags malformed translation directories", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cz-i18n-"));
    try {
      fs.mkdirSync(path.join(dir, "i18n"));
      fs.writeFileSync(path.join(dir, "i18n", "hi.yaml"), "title: ठीक शीर्षक\n");
      fs.writeFileSync(path.join(dir, "i18n", "README.hi.md"), "# ठीक\n");
      expect(validateChallengeTranslations(dir, manifest, LOCALE_CODES)).toEqual([]);

      fs.writeFileSync(path.join(dir, "i18n", "zz.yaml"), "title: nope\n");
      fs.writeFileSync(path.join(dir, "i18n", "es.yaml"), "difficulty: easy\n");
      fs.writeFileSync(path.join(dir, "i18n", "README.fr.md"), "  \n");
      fs.writeFileSync(path.join(dir, "i18n", "notes.txt"), "x");
      const errors = validateChallengeTranslations(dir, manifest, LOCALE_CODES);
      expect(errors.some((e) => e.includes("zz") && e.includes("not a registered locale"))).toBe(true);
      expect(errors.some((e) => e.startsWith("i18n/es.yaml"))).toBe(true);
      expect(errors.some((e) => e.includes("README.fr.md") && e.includes("empty"))).toBe(true);
      expect(errors.some((e) => e.includes("notes.txt"))).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("course translations", () => {
  const course = ACADEMY_COURSES[0]!;
  const firstModule = course.modules[0]!;
  const translation: CourseTranslation = {
    title: "Curso",
    modules: {
      [firstModule.id]: {
        title: "Módulo 1",
        lessons: [{ title: "Lección uno", explain: ["Párrafo."], exampleCaption: "Pie." }],
        quiz: { prompt: "¿Pregunta?", options: ["solo una"] },
      },
    },
  };

  it("translates the outline without touching ids, links, or the quiz answer", () => {
    const localized = localizeCourse(course, translation);
    const mod = localized.modules[0]!;
    expect(localized.title).toBe("Curso");
    expect(localized.slug).toBe(course.slug);
    expect(localized.description).toBe(course.description);
    expect(mod.id).toBe(firstModule.id);
    expect(mod.title).toBe("Módulo 1");
    expect(mod.lessons[0]).toBe("Lección uno");
    expect(mod.lessons.slice(1)).toEqual(firstModule.lessons.slice(1));
    expect(mod.lessons).toHaveLength(firstModule.lessons.length);
    expect(mod.challengeSlugs).toEqual(firstModule.challengeSlugs);
    expect(mod.quiz.prompt).toBe("¿Pregunta?");
    expect(mod.quiz.correctIndex).toBe(firstModule.quiz.correctIndex);
    // The wrong number of options would shift the correct answer, so English is kept.
    expect(mod.quiz.options).toEqual(firstModule.quiz.options);
    expect(localized.modules.slice(1)).toEqual(course.modules.slice(1));
    expect(localizeCourse(course, null)).toBe(course);
  });

  it("translates lesson prose and never the code example", async () => {
    const content = await loadCourseLessonContent(course.slug);
    if (!content?.[firstModule.id]?.[0]) return;
    const original = content[firstModule.id]![0]!;
    const localized = localizeLessonContent(content, translation)![firstModule.id]![0]!;
    expect(localized.title).toBe("Lección uno");
    expect(localized.explain).toEqual(["Párrafo."]);
    expect(localized.keyPoints).toEqual(original.keyPoints);
    if (original.example) {
      expect(localized.example?.code).toBe(original.example.code);
      expect(localized.example?.lang).toBe(original.example.lang);
      expect(localized.example?.caption).toBe("Pie.");
    }
    expect(localizeLessonContent(content, null)).toBe(content);
  });

  it("returns no translation for English or unknown locales", async () => {
    expect(await loadCourseTranslation(course.slug, "en")).toBeNull();
    expect(await loadCourseTranslation(course.slug, "xx")).toBeNull();
    expect(await loadCourseTranslation("no-such-course", "hi")).toBeNull();
  });

  it("registers only translations that fit their course", async () => {
    for (const locale of LOCALE_CODES) {
      for (const slug of listTranslatedCourses(locale)) {
        const source = ACADEMY_COURSES.find((c) => c.slug === slug);
        expect(source, `${locale}/${slug} translates an unknown course`).toBeDefined();
        const loaded = await loadCourseTranslation(slug, locale);
        expect(loaded, `${locale}/${slug}`).not.toBeNull();
        const moduleIds = new Set(source!.modules.map((m) => m.id));
        for (const [moduleId, mod] of Object.entries(loaded!.modules ?? {})) {
          expect(moduleIds.has(moduleId), `${locale}/${slug}: unknown module ${moduleId}`).toBe(true);
          const original = source!.modules.find((m) => m.id === moduleId)!;
          if (mod.lessons) {
            expect(mod.lessons.length, `${locale}/${slug}/${moduleId} lessons`).toBe(original.lessons.length);
          }
          if (mod.quiz?.options) {
            expect(mod.quiz.options.length, `${locale}/${slug}/${moduleId} quiz`).toBe(
              original.quiz.options.length
            );
          }
        }
      }
    }
  });
});
