import type { CourseLessonContent } from "./types";

export type { CourseLessonContent, LessonContent } from "./types";

/**
 * Lesson text for each course, loaded only for the course being opened so the rest never
 * reaches the page.
 */
const LOADERS: Record<string, () => Promise<{ content: CourseLessonContent }>> = {
  "complete-algorand": () => import("./complete-algorand"),
  "complete-aptos": () => import("./complete-aptos"),
  "complete-arbitrum": () => import("./complete-arbitrum"),
  "complete-base": () => import("./complete-base"),
  "complete-bnb": () => import("./complete-bnb"),
  "complete-cairo": () => import("./complete-cairo"),
  "complete-cardano": () => import("./complete-cardano"),
  "complete-cosmos": () => import("./complete-cosmos"),
  "complete-ethereum": () => import("./complete-ethereum"),
  "complete-move": () => import("./complete-move"),
  "complete-near": () => import("./complete-near"),
  "complete-rust": () => import("./complete-rust"),
  "complete-solana": () => import("./complete-solana"),
  "complete-solidity-2": () => import("./complete-solidity-2"),
  "complete-starknet": () => import("./complete-starknet"),
  "complete-stellar": () => import("./complete-stellar"),
  "complete-sui": () => import("./complete-sui"),
  "complete-tezos": () => import("./complete-tezos"),
  "complete-tron": () => import("./complete-tron"),
  "complete-typescript-near": () => import("./complete-typescript-near"),
  "complete-vyper": () => import("./complete-vyper"),
  "cross-language-evm-vs-near": () => import("./cross-language-evm-vs-near"),
  "defi-protocol-engineering": () => import("./defi-protocol-engineering"),
  "near-typescript-academy": () => import("./near-typescript-academy"),
  "programming-from-zero": () => import("./programming-from-zero"),
  "security-defense-arena": () => import("./security-defense-arena"),
  "solidity-engineering-academy": () => import("./solidity-engineering-academy"),
};

export const COURSES_WITH_LESSON_CONTENT: readonly string[] = Object.keys(LOADERS);

export async function loadCourseLessonContent(slug: string): Promise<CourseLessonContent | null> {
  const load = LOADERS[slug];
  if (!load) return null;
  return (await load()).content;
}
