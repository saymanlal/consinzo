import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import type { KnowledgeEntry } from "@/lib/knowledge";

/** Knowledge notes grouped under headings a newcomer can read. */
export type KnowledgeTopicId = "big-ideas" | "ethereum" | "other-chains";

export interface KnowledgeTopic {
  id: KnowledgeTopicId;
  title: string;
  lead: string;
}

export const KNOWLEDGE_TOPICS: readonly KnowledgeTopic[] = [
  {
    id: "big-ideas",
    title: "Big ideas every chain shares",
    lead: "How blockchains agree, prove things and talk to each other. Read these first.",
  },
  {
    id: "ethereum",
    title: "Ethereum and Solidity in practice",
    lead: "Safe maths, shared vaults and testing on the most used chain.",
  },
  {
    id: "other-chains",
    title: "How other chains work",
    lead: "What changes when you leave Ethereum: accounts, objects and proofs.",
  },
];

/** Notes that explain a general idea even though they are filed under one chain. */
const BIG_IDEA_SLUGS = new Set([
  "consensus-finality-pos",
  "cross-chain-messaging-replay",
  "merkle-trees-inclusion-proofs",
  "zero-knowledge-arithmetic-circuits",
]);

export function knowledgeTopicOf(entry: KnowledgeEntry): KnowledgeTopicId {
  if (BIG_IDEA_SLUGS.has(entry.slug)) return "big-ideas";
  return entry.ecosystemId === "ethereum-evm" ? "ethereum" : "other-chains";
}

/** Entry types in everyday words. */
export const ENTRY_TYPE_LABELS: Record<KnowledgeEntry["entryType"], string> = {
  language: "Language",
  compiler: "Compiler",
  sdk: "Toolkit",
  framework: "Framework",
  standard: "Standard",
  protocol: "How it works",
  tool: "Tool",
};

export function ecosystemName(id: string): string {
  return ECOSYSTEM_REGISTRY.find((e) => e.id === id)?.name ?? id;
}

export function hasEcosystemLogo(id: string): boolean {
  return ECOSYSTEM_REGISTRY.some((e) => e.id === id);
}
