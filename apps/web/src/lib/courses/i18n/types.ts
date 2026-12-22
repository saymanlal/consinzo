/**
 * Human-language translation of one Academy course. Every field is optional and anything
 * left out is shown in English. Code examples are never translated: only the prose around
 * them is.
 */
export interface CourseTranslation {
  title?: string;
  description?: string;
  /** Replaces the course's `difficulty` label, e.g. "Level 0: Absolute Beginner". */
  difficulty?: string;
  durationLabel?: string;
  /** Keyed by module id. */
  modules?: Readonly<Record<string, ModuleTranslation>>;
}

export interface ModuleTranslation {
  title?: string;
  summary?: string;
  /** One entry per lesson, in the module's lesson order. Use `null` to skip a lesson. */
  lessons?: ReadonlyArray<LessonTranslation | null>;
  quiz?: {
    prompt?: string;
    /** Must have the same number of options, in the same order, as the English quiz. */
    options?: readonly string[];
    explanation?: string;
  };
}

export interface LessonTranslation {
  title?: string;
  /** Replaces the lesson's paragraphs. */
  explain?: readonly string[];
  /** Replaces the sentence under the code example. The code itself stays as written. */
  exampleCaption?: string;
  keyPoints?: readonly string[];
}
