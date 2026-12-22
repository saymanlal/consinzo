import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { BookOpen, Compass, Layers, Lightbulb, Terminal } from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { LearnGuide } from "@/components/learn-guide";
import { KnowledgeExplorer } from "@/components/knowledge-explorer";
import { GLOSSARY_TERMS, KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { getI18n } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("explore.meta.knowledge.title"),
    description: t("explore.meta.knowledge.description"),
    path: "/knowledge",
    locale,
  });
}

export default async function KnowledgePage({ params }: { params: Promise<{ locale: string }> }) {
  const { t, rich } = await getI18n((await params).locale);
  const ecosystemsCovered = new Set(KNOWLEDGE_ENTRIES.map((e) => e.ecosystemId)).size;
  const practiceCount = new Set(KNOWLEDGE_ENTRIES.flatMap((e) => e.relatedChallengeSlugs)).size;

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 lg:px-6">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <BookOpen className="h-3.5 w-3.5" />
            {t("explore.knowledge.eyebrow")}
          </div>
          <h1 className="cz-page-title mt-2">
            {rich("explore.knowledge.title", { b: (c) => <b>{c}</b> })}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {t("explore.knowledge.intro")}
          </p>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>{t("explore.knowledge.figures.notes")}</dt>
            <dd>{KNOWLEDGE_ENTRIES.length}</dd>
          </div>
          <div>
            <dt>{t("explore.knowledge.figures.blockchains")}</dt>
            <dd>{ecosystemsCovered}</dd>
          </div>
          <div>
            <dt>{t("explore.knowledge.figures.challenges")}</dt>
            <dd>{practiceCount}</dd>
          </div>
          <div>
            <dt>{t("explore.knowledge.figures.keyWords")}</dt>
            <dd>{GLOSSARY_TERMS.length}</dd>
          </div>
        </dl>
      </header>

      <LearnGuide
        stepLabel={(n) => t("academy.guide.step", { number: n })}
        title={t("explore.knowledge.guide.title")}
        steps={[
          {
            icon: Compass,
            title: t("explore.knowledge.guide.pickTitle"),
            text: t("explore.knowledge.guide.pickText"),
          },
          {
            icon: Lightbulb,
            title: t("explore.knowledge.guide.simpleTitle"),
            text: t("explore.knowledge.guide.simpleText"),
          },
          {
            icon: Layers,
            title: t("explore.knowledge.guide.deeperTitle"),
            text: t("explore.knowledge.guide.deeperText"),
          },
          {
            icon: Terminal,
            title: t("explore.knowledge.guide.tryTitle"),
            text: t("explore.knowledge.guide.tryText"),
          },
        ]}
      />

      <KnowledgeExplorer entries={KNOWLEDGE_ENTRIES} />

      <section className="space-y-4 border-t border-zinc-200 pt-8">
        <div>
          <h2 className="cz-section-title">{t("explore.knowledge.glossary.title")}</h2>
          <p className="cz-section-lead">{t("explore.knowledge.glossary.lead")}</p>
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
                {item.plain && <span>{t("explore.knowledge.glossary.precisely")} </span>}
                {item.definition}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
