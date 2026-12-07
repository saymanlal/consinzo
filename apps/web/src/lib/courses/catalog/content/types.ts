/** One readable lesson inside a course module. Plain text only: no Markdown, no HTML. */
export interface LessonContent {
  /** Must equal the lesson title listed in the module's `lessons` array, in the same order. */
  title: string;
  /** Two or three short paragraphs that teach the idea to a beginner. */
  explain: readonly string[];
  /** A small, correct example. Optional when code would not help. */
  example?: {
    /** Language label shown above the code, for example "Solidity" or "Move". */
    lang: string;
    code: string;
    /** One sentence saying what the example shows. */
    caption: string;
  };
  /** Two or three one-line takeaways. */
  keyPoints: readonly string[];
}

/** Lessons for one course, keyed by module id. */
export type CourseLessonContent = Record<string, readonly LessonContent[]>;
