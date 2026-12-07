import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { FileCode2, Globe2, Languages, Network, Rocket } from "lucide-react";
import {
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
} from "@consinzo/ecosystem-registry";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { EcosystemHub } from "@/components/ecosystem-hub";
import { LearnGuide } from "@/components/learn-guide";

export const metadata: Metadata = pageMetadata({
  title: "Blockchain Ecosystems Explained",
  description:
    "Every blockchain in plain words: what it is, which language you write, and what you can code today. Switch to the technical view for virtual machines, pinned toolchains and side-by-side architecture comparisons.",
  path: "/ecosystems",
});

export default function EcosystemsPage() {
  const allChallenges = listPublishedChallenges();
  const challengeCounts: Record<string, number> = {};
  for (const c of allChallenges) {
    challengeCounts[c.ecosystem] = (challengeCounts[c.ecosystem] ?? 0) + 1;
  }
  const guideSlugs: Record<string, string> = {};
  for (const entry of KNOWLEDGE_ENTRIES) {
    if (entry.ecosystemId && !guideSlugs[entry.ecosystemId]) {
      guideSlugs[entry.ecosystemId] = entry.slug;
    }
  }

  const liveCount = ECOSYSTEM_REGISTRY.filter((e) => (challengeCounts[e.id] ?? 0) > 0).length;

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 lg:px-6">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <Globe2 className="h-3.5 w-3.5" />
            Ecosystems
          </div>
          <h1 className="cz-page-title mt-2">
            Every blockchain, <b>in plain words.</b>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            An ecosystem is one blockchain together with its programming language and tools. Pick
            one to see what it is, what you would write, and whether you can already code for it
            here. Builders can switch to the technical view at any time.
          </p>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>blockchains</dt>
            <dd>{ECOSYSTEM_REGISTRY.length}</dd>
          </div>
          <div>
            <dt>you can code now</dt>
            <dd>{liveCount}</dd>
          </div>
          <div>
            <dt>languages</dt>
            <dd>{LANGUAGE_REGISTRY.length}</dd>
          </div>
          <div>
            <dt>more to explore</dt>
            <dd>{DISCOVERY_ECOSYSTEM_REGISTRY.length}</dd>
          </div>
        </dl>
      </header>

      <LearnGuide
        title="New to Web3? Three ideas are enough to start"
        steps={[
          {
            icon: Network,
            title: "A blockchain is a shared computer",
            text: "Thousands of machines keep the same record. No single company owns it or can quietly change it.",
          },
          {
            icon: FileCode2,
            title: "A smart contract is a program on it",
            text: "A small piece of code that holds money or data and follows its rules exactly, for everyone.",
          },
          {
            icon: Languages,
            title: "Each chain has its own language",
            text: "Ethereum uses Solidity, Solana uses Rust, Sui and Aptos use Move. The ideas carry over.",
          },
          {
            icon: Rocket,
            title: "Start with one, then branch out",
            text: "Most people begin with Ethereum. Open its course, solve a few challenges, then compare.",
          },
        ]}
      />

      <EcosystemHub challengeCounts={challengeCounts} guideSlugs={guideSlugs} />
    </div>
  );
}
