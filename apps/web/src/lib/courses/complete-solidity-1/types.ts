export interface LessonKnowledgeCheck {
  question: string;
  options: readonly [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface AcademyTutorLesson {
  id: string;
  moduleId: string;
  order: number;
  title: string;
  whatWeLearn: string;
  whyNeeded: string;
  simpleDefinition: string;
  easyExplanation: string;
  nonTechnicalExample: string;
  web3Example: string;
  syntax: string;
  workingCode: string;
  lineByLine: readonly string[];
  commonMistakes: readonly string[];
  realWorldApps: readonly string[];
  /** Inline practice checks inside the lesson (separate from the 50-question theory assessment). */
  knowledgeChecks: readonly [LessonKnowledgeCheck, LessonKnowledgeCheck, LessonKnowledgeCheck];
}

export type TheoryDifficulty = "easy" | "medium" | "hard";

export type TheoryFormat =
  | "mcq"
  | "true-false"
  | "fill-blank"
  | "predict-output"
  | "find-error"
  | "explain-concept"
  | "real-world-scenario";

export interface AcademyTheoryQuestion {
  id: string;
  number: number;
  moduleId: string;
  difficulty: TheoryDifficulty;
  format: TheoryFormat;
  prompt: string;
  codeSnippet?: string;
  options?: readonly string[];
  /** Case-insensitive exact answer (or matched option text). Never sent to client pre-submission. */
  correctAnswer: string;
  explanation: string;
  realWorldExample: string;
  whyOthersIncorrect: string;
}

export interface PublicTheoryQuestion {
  id: string;
  number: number;
  moduleId: string;
  difficulty: TheoryDifficulty;
  format: TheoryFormat;
  prompt: string;
  codeSnippet?: string;
  options?: readonly string[];
}

export interface AcademyGuidedProject {
  id: string;
  number: number;
  title: string;
  summary: string;
  problemStatement: string;
  architecture: readonly string[];
  learningObjectives: readonly string[];
  stepByStep: readonly { step: number; title: string; detail: string; code?: string }[];
  completeSourceCode: string;
  functionExplanations: readonly { signature: string; explanation: string }[];
  testCases: readonly { name: string; assertion: string }[];
  deploymentInstructions: readonly string[];
  securityConsiderations: readonly string[];
  /** Server-verified SolveDeck challenges that must pass to validate this guided project. */
  requiredChallengeSlugs: readonly string[];
}
