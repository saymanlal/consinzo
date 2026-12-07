import { describe, expect, it } from "vitest";
import { ACADEMY_COURSES } from "@/lib/academy";
import { COURSES_WITH_LESSON_CONTENT, loadCourseLessonContent } from "./index";

const normalise = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

describe("academy lesson content", () => {
  it("covers every course that has no dedicated workspace", () => {
    const needsContent = ACADEMY_COURSES.filter(
      (c) => !c.hasTheoryAssessment && !c.modules.some((m) => m.detailedLessons?.length)
    ).map((c) => c.slug);
    expect([...COURSES_WITH_LESSON_CONTENT].sort()).toEqual([...needsContent].sort());
  });

  it.each(COURSES_WITH_LESSON_CONTENT.map((slug) => [slug]))(
    "%s has a written lesson for every lesson title",
    async (slug) => {
      const course = ACADEMY_COURSES.find((c) => c.slug === slug)!;
      const content = (await loadCourseLessonContent(slug))!;
      for (const mod of course.modules) {
        const written = content[mod.id] ?? [];
        expect(written.map((l) => normalise(l.title)), `${slug} / ${mod.id}`).toEqual(
          mod.lessons.map(normalise)
        );
        for (const lesson of written) {
          expect(lesson.explain.length, `${slug} / ${lesson.title}`).toBeGreaterThan(0);
          expect(lesson.keyPoints.length, `${slug} / ${lesson.title}`).toBeGreaterThan(0);
        }
      }
    }
  );
});
