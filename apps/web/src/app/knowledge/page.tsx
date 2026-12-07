import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { BookOpen, Compass, Layers, Lightbulb, Terminal } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { LearnGuide } from "@/components/learn-guide";
import { KnowledgeExplorer } from "@/components/knowledge-explorer";
import { GLOSSARY_TERMS, KNOWLEDGE_ENTRIES } from "@/lib/knowledge";

export const metadata: Metadata = pageMetadata({
  title: "Knowledge Hub",
  description:
    "Web3 ideas explained in plain words first, then in full technical detail. Version-pinned reference notes on Solidity, EVM standards, consensus, security patterns, Foundry and NEAR, each with its source and the challenges that exercise it.",
  path: "/knowledge",
});

export default function KnowledgePage() {
  const ecosystemsCovered = new Set(KNOWLEDGE_ENTRIES.map((e) => e.ecosystemId)).size;
  const practiceCount = new Set(KNOWLEDGE_ENTRIES.flatMap((e) => e.relatedChallengeSlugs)).size;

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 lg:px-6">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <BookOpen className="h-3.5 w-3.5" />
            Knowledge
          </div>
          <h1 className="cz-page-title mt-2">
            One idea per note. <b>Plain words first.</b>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            Each note explains one Web3 idea. It opens with a short everyday explanation, then
            gives the exact technical detail, the official source and challenges where you can
            try it yourself.
          </p>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>notes</dt>
            <dd>{KNOWLEDGE_ENTRIES.length}</dd>
          </div>
          <div>
            <dt>blockchains</dt>
            <dd>{ecosystemsCovered}</dd>
          </div>
          <div>
            <dt>linked challenges</dt>
            <dd>{practiceCount}</dd>
          </div>
          <div>
            <dt>key words</dt>
            <dd>{GLOSSARY_TERMS.length}</dd>
          </div>
        </dl>
      </header>

      <LearnGuide
        title="How to use this page"
        steps={[
          {
            icon: Compass,
            title: "Pick a topic",
            text: "New here? Start with “Big ideas every chain shares”. They apply everywhere.",
          },
          {
            icon: Lightbulb,
            title: "Read the simple version",
            text: "Every note starts with two plain sentences and one everyday comparison.",
          },
          {
            icon: Layers,
            title: "Go deeper when ready",
            text: "Switch to Technical for versions, exact rules and code. Nothing is hidden.",
          },
          {
            icon: Terminal,
            title: "Try it in a challenge",
            text: "Most notes link to challenges that use the idea, so you learn by doing.",
          },
        ]}
      />

      <KnowledgeExplorer entries={KNOWLEDGE_ENTRIES} />

      <section className="space-y-4 border-t border-zinc-200 pt-8">
        <div>
          <h2 className="cz-section-title">Words you will keep hearing</h2>
          <p className="cz-section-lead">
            Each word in one plain sentence, followed by the precise definition.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {GLOSSARY_TERMS.map((item) => (
            <Card key={item.term} className="cz-xterm">
              <div className="flex items-start justify-between gap-2">
                <h3>{item.term}</h3>
                <Badge tone="neutral">{item.category}</Badge>
              </div>
              {item.plain && <p className="cz-xterm-plain">{item.plain}</p>}
              <p className="cz-xterm-def">
                {item.plain && <span>Precisely: </span>}
                {item.definition}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
