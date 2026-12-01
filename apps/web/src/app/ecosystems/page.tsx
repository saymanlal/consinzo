import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { Cpu } from "lucide-react";
import {
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
} from "@consinzo/ecosystem-registry";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { EcosystemHub } from "@/components/ecosystem-hub";

export const metadata: Metadata = pageMetadata({
  title: "Ecosystem Hub & Architecture Registry",
  description:
    "Explore blockchain ecosystems, virtual machines, pinned toolchains, verified capability matrices, and side-by-side architecture comparisons.",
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

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
          <Cpu className="h-4 w-4 text-blue-700" />
          Ecosystem Hub
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Blockchain Ecosystems, VMs & Verified Toolchains
        </h1>
        <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
          {ECOSYSTEM_REGISTRY.length} core curriculum ecosystems, {DISCOVERY_ECOSYSTEM_REGISTRY.length}{" "}
          extended discovery networks, and {LANGUAGE_REGISTRY.length} smart-contract and protocol
          languages. Every runtime capability is explicitly verified and gated.
        </p>
      </div>

      <EcosystemHub challengeCounts={challengeCounts} guideSlugs={guideSlugs} />
    </div>
  );
}
