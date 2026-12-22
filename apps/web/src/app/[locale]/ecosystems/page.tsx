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
import { getI18n } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("explore.meta.ecosystems.title"),
    description: t("explore.meta.ecosystems.description"),
    path: "/ecosystems",
    locale,
  });
}

export default async function EcosystemsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { t, rich } = await getI18n((await params).locale);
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
            {t("explore.ecosystems.eyebrow")}
          </div>
          <h1 className="cz-page-title mt-2">
            {rich("explore.ecosystems.title", { b: (c) => <b>{c}</b> })}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {t("explore.ecosystems.intro")}
          </p>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>{t("explore.ecosystems.figures.blockchains")}</dt>
            <dd>{ECOSYSTEM_REGISTRY.length}</dd>
          </div>
          <div>
            <dt>{t("explore.ecosystems.figures.live")}</dt>
            <dd>{liveCount}</dd>
          </div>
          <div>
            <dt>{t("explore.ecosystems.figures.languages")}</dt>
            <dd>{LANGUAGE_REGISTRY.length}</dd>
          </div>
          <div>
            <dt>{t("explore.ecosystems.figures.discovery")}</dt>
            <dd>{DISCOVERY_ECOSYSTEM_REGISTRY.length}</dd>
          </div>
        </dl>
      </header>

      <LearnGuide
        stepLabel={(n) => t("academy.guide.step", { number: n })}
        title={t("explore.ecosystems.guide.title")}
        steps={[
          {
            icon: Network,
            title: t("explore.ecosystems.guide.blockchainTitle"),
            text: t("explore.ecosystems.guide.blockchainText"),
          },
          {
            icon: FileCode2,
            title: t("explore.ecosystems.guide.contractTitle"),
            text: t("explore.ecosystems.guide.contractText"),
          },
          {
            icon: Languages,
            title: t("explore.ecosystems.guide.languageTitle"),
            text: t("explore.ecosystems.guide.languageText"),
          },
          {
            icon: Rocket,
            title: t("explore.ecosystems.guide.startTitle"),
            text: t("explore.ecosystems.guide.startText"),
          },
        ]}
      />

      <EcosystemHub challengeCounts={challengeCounts} guideSlugs={guideSlugs} />
    </div>
  );
}
