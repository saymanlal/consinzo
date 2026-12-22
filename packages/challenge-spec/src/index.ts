import { z } from "zod";

export const ScoringWeightsSchema = z
  .object({
    functional_correctness: z.number().min(0).max(100),
    security_invariants: z.number().min(0).max(100),
    efficiency: z.number().min(0).max(100),
    code_quality: z.number().min(0).max(100),
  })
  .refine(
    (w) =>
      w.functional_correctness + w.security_invariants + w.efficiency + w.code_quality === 100,
    { message: "Scoring weights must sum to exactly 100" }
  );

export const HintSchema = z.object({
  order: z.number().int().min(1),
  title: z.string().min(3).max(120),
  content: z.string().min(10),
});

export const DocumentationRefSchema = z.object({
  title: z.string().min(2),
  url: z.string().url(),
  source: z.string().min(2),
  version: z.string().min(1),
  verified_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const LanguageVariantRefSchema = z.object({
  language: z.string().min(2),
  ecosystem: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(2).optional(),
});

export type LanguageVariantRef = z.infer<typeof LanguageVariantRefSchema>;

export const ChallengeManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(4).max(120),
  description: z.string().min(20).max(1000),
  ecosystem: z.enum([
    "ethereum-evm",
    "bnb",
    "base",
    "arbitrum",
    "tron",
    "solana",
    "sui",
    "aptos",
    "stellar",
    "starknet",
    "cardano",
    "near",
    "cosmos",
    "algorand",
    "tezos",
  ]),
  language: z.string().min(2),
  language_variants: z.array(LanguageVariantRefSchema).default([]),
  challenge_model: z
    .enum(["universal", "ecosystem-specific", "multi-ecosystem"])
    .default("ecosystem-specific"),
  canonical_id: z.string().regex(/^[a-z0-9-]+$/).optional(),
  estimated_minutes: z.number().int().min(5).max(480).optional(),
  learning_objectives: z.array(z.string().min(4)).default([]),
  prerequisites: z.array(z.string().min(2)).default([]),
  common_mistakes: z.array(z.string().min(4)).default([]),
  difficulty: z.enum(["beginner", "easy", "normal", "intermediate", "hard", "legend"]),
  category: z.enum([
    "programming-fundamentals",
    "smart-contract-engineering",
    "protocol-implementation",
    "defi-engineering",
    "token-standards",
    "blockchain-infrastructure",
    "advanced-blockchain-systems",
    "security-engineering",
    "cross-chain-development",
    "ecosystem-integrations",
  ]),
  tags: z.array(z.string().min(1)).min(1).max(10),
  toolchain: z.object({
    compiler: z.string().min(2),
    version: z.string().min(1),
    runner: z.string().min(2),
    evm_version: z.string().optional(),
  }),
  starter: z.object({
    entry_file: z.string().min(1),
    editable_files: z.array(z.string()).min(1),
    readonly_files: z.array(z.string()).default([]),
  }),
  tests: z.object({
    public_suite: z.string().min(1),
    hidden_suite: z.string().optional(),
    timeout_ms: z.number().int().min(1000).max(30000).default(15000),
  }),
  scoring: z.object({
    max_points: z.number().int().min(10).max(1000).default(100),
    gas_budget: z.number().int().positive().optional(),
    weights: ScoringWeightsSchema.default({
      functional_correctness: 60,
      security_invariants: 25,
      efficiency: 10,
      code_quality: 5,
    }),
  }),
  hints: z.array(HintSchema).default([]),
  solution_unlock_policy: z.enum(["after_pass", "after_3_attempts", "never_in_contest"]).default("after_pass"),
  documentation_references: z.array(DocumentationRefSchema).min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  maintainer: z.string().min(2),
  reviewer: z.string().min(2),
  publication_status: z.enum(["draft", "in_review", "published", "archived"]),
  is_security_mission: z.boolean().default(false),
});

export type ChallengeManifest = z.infer<typeof ChallengeManifestSchema>;

export interface PublicChallengeView {
  manifest: ChallengeManifest;
  readmeMarkdown: string;
  starterFiles: Array<{ path: string; content: string; readOnly: boolean }>;
  publicTests: Array<{ path: string; content: string }>;
  // Notice: hiddenTests and referenceSolution are NEVER present on PublicChallengeView
  hasHiddenTests: boolean;
}

/**
 * Human-language translation of a challenge's learner-facing text. Lives next to the
 * manifest as `i18n/<locale>.yaml`; the translated statement is `i18n/README.<locale>.md`.
 * Every field is optional: whatever is missing is shown in English. Nothing that affects
 * grading (toolchain, files, tests, scoring) can be translated.
 */
export const ChallengeTranslationSchema = z
  .object({
    title: z.string().min(2).max(160).optional(),
    description: z.string().min(10).max(1400).optional(),
    learning_objectives: z.array(z.string().min(2)).optional(),
    common_mistakes: z.array(z.string().min(2)).optional(),
    hints: z
      .array(
        z
          .object({
            /** Matches `hints[].order` in the manifest. */
            order: z.number().int().positive(),
            title: z.string().min(1).optional(),
            content: z.string().min(1).optional(),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

export type ChallengeTranslation = z.infer<typeof ChallengeTranslationSchema>;

/** File names of a challenge package's translation overlay for one locale. */
export function challengeTranslationPaths(locale: string): { manifest: string; readme: string } {
  return { manifest: `i18n/${locale}.yaml`, readme: `i18n/README.${locale}.md` };
}

/**
 * Returns the manifest with its learner-facing text replaced by the translation. List
 * fields are replaced only when the translation has the same number of items, so a stale
 * translation can never drop or misalign an objective; hints are matched by `order`.
 */
export function applyChallengeTranslation(
  manifest: ChallengeManifest,
  translation: ChallengeTranslation
): ChallengeManifest {
  const sameLength = (translated: string[] | undefined, original: string[]) =>
    translated && translated.length === original.length ? translated : original;
  const hintsByOrder = new Map((translation.hints ?? []).map((hint) => [hint.order, hint]));
  return {
    ...manifest,
    title: translation.title ?? manifest.title,
    description: translation.description ?? manifest.description,
    learning_objectives: sameLength(translation.learning_objectives, manifest.learning_objectives),
    common_mistakes: sameLength(translation.common_mistakes, manifest.common_mistakes),
    hints: manifest.hints.map((hint) => {
      const translated = hintsByOrder.get(hint.order);
      return translated
        ? { ...hint, title: translated.title ?? hint.title, content: translated.content ?? hint.content }
        : hint;
    }),
  };
}

/** Problems with a translation that would silently fall back to English. */
export function findChallengeTranslationIssues(
  manifest: ChallengeManifest,
  translation: ChallengeTranslation
): string[] {
  const issues: string[] = [];
  const lists = [
    ["learning_objectives", translation.learning_objectives, manifest.learning_objectives],
    ["common_mistakes", translation.common_mistakes, manifest.common_mistakes],
  ] as const;
  for (const [name, translated, original] of lists) {
    if (translated && translated.length !== original.length) {
      issues.push(`${name} has ${translated.length} item(s) but the manifest has ${original.length}`);
    }
  }
  const orders = new Set(manifest.hints.map((hint) => hint.order));
  for (const hint of translation.hints ?? []) {
    if (!orders.has(hint.order)) issues.push(`hint order ${hint.order} does not exist in the manifest`);
  }
  return issues;
}
