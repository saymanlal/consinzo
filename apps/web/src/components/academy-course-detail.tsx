import React from "react";
import type { AcademyCourse } from "@/lib/academy";
import type { PracticeChallenge } from "@/lib/academy-practice";
import type { CourseLessonContent } from "@/lib/courses/catalog/content/types";
import type { PublicTheoryQuestion } from "@/lib/courses/complete-solidity-1/types";
import { AcademyCoursePlayer } from "./academy-course-player";
import { AcademySolidityWorkspace } from "./academy-solidity-workspace";

export function AcademyCourseDetail({
  course,
  lessonContent = null,
  practiceMeta = {},
  publicTheoryQuestions = [],
}: {
  course: AcademyCourse;
  lessonContent?: CourseLessonContent | null;
  practiceMeta?: Record<string, PracticeChallenge>;
  publicTheoryQuestions?: readonly PublicTheoryQuestion[];
}) {
  const hasRichWorkspace =
    Boolean(course.hasTheoryAssessment) ||
    Boolean(course.guidedProjects?.length) ||
    course.modules.some((m) => Boolean(m.detailedLessons?.length));

  if (hasRichWorkspace) {
    return (
      <AcademySolidityWorkspace course={course} publicTheoryQuestions={publicTheoryQuestions} />
    );
  }
  return <AcademyCoursePlayer course={course} lessonContent={lessonContent} practiceMeta={practiceMeta} />;
}
