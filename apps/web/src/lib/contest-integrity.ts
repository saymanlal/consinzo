import crypto from "node:crypto";
import type { ProjectFile } from "@consinzo/shared";

export interface SubmissionCodeFingerprint {
  normalizedHash: string;
  winnowHashes: number[];
  tokenCount: number;
}

export interface FingerprintComparisonResult {
  similarityPercent: number;
  exactNormalizedMatch: boolean;
  sharedHashes: number;
}

export type PlagiarismSeverity = "high" | "critical";

const MIN_TOKENS_FOR_COMPARISON = 24;
const KGRAM_SIZE = 10;
const WINNOW_WINDOW = 4;

const LANGUAGE_KEYWORDS = new Set([
  // Solidity / EVM
  "pragma",
  "solidity",
  "import",
  "contract",
  "interface",
  "library",
  "abstract",
  "is",
  "struct",
  "enum",
  "event",
  "error",
  "modifier",
  "function",
  "constructor",
  "fallback",
  "receive",
  "public",
  "private",
  "internal",
  "external",
  "view",
  "pure",
  "payable",
  "virtual",
  "override",
  "immutable",
  "constant",
  "storage",
  "memory",
  "calldata",
  "mapping",
  "returns",
  "return",
  "require",
  "revert",
  "assert",
  "emit",
  "unchecked",
  "using",
  "for",
  "if",
  "else",
  "while",
  "do",
  "break",
  "continue",
  "try",
  "catch",
  "new",
  "delete",
  "msg",
  "sender",
  "value",
  "block",
  "timestamp",
  "tx",
  "origin",
  "uint",
  "uint8",
  "uint16",
  "uint32",
  "uint64",
  "uint128",
  "uint256",
  "int",
  "int256",
  "bool",
  "address",
  "bytes",
  "bytes32",
  "string",
  "true",
  "false",
  // Rust / Anchor / Soroban / Move / TS / Python
  "fn",
  "pub",
  "let",
  "mut",
  "const",
  "impl",
  "trait",
  "match",
  "async",
  "await",
  "function",
  "export",
  "class",
  "def",
  "self",
]);

function stripCommentsAndBoilerplate(raw: string): string {
  // Remove block comments, line comments, SPDX headers, pragma lines, and import declarations.
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/^\s*#[^\n]*/gm, " ")
    .replace(/^\s*(pragma|import)\b[^\n;]*;?/gim, " ");
}

/**
 * Converts source code into a canonical token stream where identifiers, numbers, and strings
 * are normalized so variable renaming and whitespace formatting changes do not mask plagiarism.
 */
export function canonicalizeSourceTokens(files: readonly Pick<ProjectFile, "path" | "content">[]): string[] {
  const sorted = [...files]
    .filter((f) => f.path.startsWith("src/"))
    .sort((a, b) => a.path.localeCompare(b.path));

  const tokens: string[] = [];
  const tokenPattern = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|0x[0-9a-fA-F]+|\d+|[A-Za-z_][A-Za-z0-9_]*|[{}()[\].,;:=<>!+\-*/%&|^~?]+/g;

  for (const file of sorted) {
    const cleaned = stripCommentsAndBoilerplate(file.content);
    const matches = cleaned.match(tokenPattern) ?? [];
    for (const raw of matches) {
      if (raw.startsWith('"') || raw.startsWith("'")) {
        tokens.push("_STR_");
      } else if (/^(0x[0-9a-fA-F]+|\d+)$/.test(raw)) {
        tokens.push("_NUM_");
      } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(raw)) {
        const lower = raw.toLowerCase();
        tokens.push(LANGUAGE_KEYWORDS.has(lower) ? lower : "_ID_");
      } else {
        tokens.push(raw);
      }
    }
  }
  return tokens;
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function computeAllKgramHashes(tokens: readonly string[], k: number): number[] {
  if (tokens.length < k) return [];
  const hashes: number[] = [];
  for (let i = 0; i <= tokens.length - k; i++) {
    const gram = tokens.slice(i, i + k).join(" ");
    hashes.push(fnv1a32(gram));
  }
  return hashes;
}

function winnowHashes(kgramHashes: readonly number[], windowSize: number): number[] {
  if (kgramHashes.length === 0) return [];
  if (kgramHashes.length <= windowSize) {
    return Array.from(new Set(kgramHashes)).sort((a, b) => a - b);
  }
  const selected = new Set<number>();
  for (let i = 0; i <= kgramHashes.length - windowSize; i++) {
    let minVal = kgramHashes[i]!;
    for (let j = 1; j < windowSize; j++) {
      const candidate = kgramHashes[i + j]!;
      if (candidate <= minVal) minVal = candidate;
    }
    selected.add(minVal);
  }
  return Array.from(selected).sort((a, b) => a - b);
}

/**
 * Generates an anonymized structural fingerprint for contest submissions.
 * Starter template k-grams (if provided) are excluded so unmodified starter boilerplate
 * never triggers false-positive plagiarism matches.
 */
export function buildSubmissionFingerprint(
  files: readonly Pick<ProjectFile, "path" | "content">[],
  starterFiles: readonly Pick<ProjectFile, "path" | "content">[] = []
): SubmissionCodeFingerprint {
  const tokens = canonicalizeSourceTokens(files);
  const starterTokens = starterFiles.length > 0 ? canonicalizeSourceTokens(starterFiles) : [];
  const starterSet = new Set(computeAllKgramHashes(starterTokens, KGRAM_SIZE));

  const submissionKgrams = computeAllKgramHashes(tokens, KGRAM_SIZE).filter(
    (h) => !starterSet.has(h)
  );
  const winnowed = winnowHashes(submissionKgrams, WINNOW_WINDOW);
  const normalizedHash = crypto.createHash("sha256").update(tokens.join(" ")).digest("hex");

  return {
    normalizedHash,
    winnowHashes: winnowed,
    tokenCount: tokens.length,
  };
}

/**
 * Compares two fingerprints using exact canonical matching plus blended containment & Jaccard
 * overlap over winnowed k-gram hashes. Ignores trivially short skeletons (< 24 tokens).
 */
export function compareCodeFingerprints(
  fpA: SubmissionCodeFingerprint,
  fpB: SubmissionCodeFingerprint
): FingerprintComparisonResult {
  if (
    fpA.tokenCount < MIN_TOKENS_FOR_COMPARISON ||
    fpB.tokenCount < MIN_TOKENS_FOR_COMPARISON
  ) {
    return { similarityPercent: 0, exactNormalizedMatch: false, sharedHashes: 0 };
  }

  if (fpA.normalizedHash === fpB.normalizedHash) {
    return {
      similarityPercent: 100,
      exactNormalizedMatch: true,
      sharedHashes: Math.max(fpA.winnowHashes.length, 1),
    };
  }

  if (fpA.winnowHashes.length === 0 || fpB.winnowHashes.length === 0) {
    return { similarityPercent: 0, exactNormalizedMatch: false, sharedHashes: 0 };
  }

  const setA = new Set(fpA.winnowHashes);
  const setB = new Set(fpB.winnowHashes);
  let shared = 0;
  for (const h of setA) {
    if (setB.has(h)) shared++;
  }
  if (shared === 0) {
    return { similarityPercent: 0, exactNormalizedMatch: false, sharedHashes: 0 };
  }

  const containment = shared / Math.min(setA.size, setB.size);
  const union = setA.size + setB.size - shared;
  const jaccard = union > 0 ? shared / union : 0;
  const blended = Math.min(1, Math.max(containment * 0.8 + jaccard * 0.2, jaccard));
  return {
    similarityPercent: Math.round(blended * 100),
    exactNormalizedMatch: false,
    sharedHashes: shared,
  };
}

export function classifyPlagiarismSeverity(
  similarityPercent: number,
  threshold = 78
): PlagiarismSeverity | null {
  if (similarityPercent >= 92) return "critical";
  if (similarityPercent >= threshold) return "high";
  return null;
}

/**
 * Computes ICPC-style time penalty in minutes: elapsed minutes from contest start to first
 * passing submission, plus `penaltyMinutesPerWrong` (default 20) per earlier failed attempt.
 */
export function computeIcpcPenaltyMinutes(
  contestStartsAtIso: string,
  firstAcceptedAtIso: string | undefined,
  wrongAttemptsBeforePass: number,
  penaltyMinutesPerWrong = 20
): number {
  if (!firstAcceptedAtIso) return 0;
  const startMs = new Date(contestStartsAtIso).getTime();
  const acceptMs = new Date(firstAcceptedAtIso).getTime();
  const elapsedMin = Math.max(0, Math.floor((acceptMs - startMs) / 60_000));
  return elapsedMin + Math.max(0, wrongAttemptsBeforePass) * penaltyMinutesPerWrong;
}

/**
 * Fair team scoring: each challenge in the contest contributes ONLY the best score achieved
 * by any active (non-disqualified) member of the team, preventing multi-member score inflation.
 */
export function computeFairTeamScore(
  memberBestScoresByChallenge: Array<ReadonlyMap<string, number>>,
  challengeSlugs: readonly string[]
): number {
  let total = 0;
  for (const slug of challengeSlugs) {
    let bestForChallenge = 0;
    for (const memberMap of memberBestScoresByChallenge) {
      const candidate = memberMap.get(slug) ?? 0;
      if (candidate > bestForChallenge) bestForChallenge = candidate;
    }
    total += bestForChallenge;
  }
  return Math.round(total * 100) / 100;
}
