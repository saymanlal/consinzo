import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { BookOpen } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { KnowledgeExplorer } from "@/components/knowledge-explorer";
import { GLOSSARY_TERMS, KNOWLEDGE_ENTRIES } from "@/lib/knowledge";

export const metadata: Metadata = pageMetadata({
  title: "Knowledge Hub",
  description:
    "Version-pinned reference notes on Solidity, EVM standards, consensus, security patterns, Foundry and NEAR, each with its source and the challenges that exercise it.",
  path: "/knowledge",
});

export default function KnowledgePage() {
  const ecosystemsCovered = new Set(KNOWLEDGE_ENTRIES.map((e) => e.ecosystemId)).size;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-10">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
          <BookOpen className="h-4 w-4 text-blue-700" />
          Curated Multi-Chain Knowledge Hub
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Versioned Standards, Languages &amp; Security References
        </h1>
        <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
          Every article tracks explicit toolchain versions, official canonical sources, and verification
          dates across {ecosystemsCovered} supported blockchain ecosystems.
        </p>
      </div>

      <KnowledgeExplorer entries={KNOWLEDGE_ENTRIES} />

      <section className="border-t border-zinc-200 pt-8 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Protocol &amp; Security Glossary</h2>
          <p className="text-xs text-zinc-600">
            Concise definitions of core VM, consensus, cryptography, and smart-contract security terms.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GLOSSARY_TERMS.map((item) => (
            <Card key={item.term} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-950">{item.term}</span>
                <Badge tone="neutral">{item.category}</Badge>
              </div>
              <p className="text-xs leading-relaxed text-zinc-600">{item.definition}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
