import type { Metadata } from "next";
import { BookOpen, Code2, Compass, FlaskConical, KeyRound, Lightbulb } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { pageMetadata } from "@/lib/site";
import { listPublishedChallenges } from "@/lib/challenges";
import { ChallengeCatalogueClient } from "@/components/challenge-catalogue";
import { GuestNotice } from "@/components/guest-notice";
import {
  HINTS_STEP_KEY,
  LEARN_GUIDE_STEP_KEY,
  LEARN_GUIDE_TITLE_KEY,
  LearnGuide,
  SOLUTION_STEP_KEY,
} from "@/components/learn-guide";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("challenges.meta.title"),
    description: t("challenges.meta.description"),
    path: "/challenges",
    keywords: [
      "SolveDeck",
      t("challenges.meta.keyword.solidityChallenges"),
      t("challenges.meta.keyword.foundryChallenges"),
      t("challenges.meta.keyword.web3Practice"),
    ],
    locale,
  });
}

export default async function ChallengesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { t, rich, locale } = await getI18n((await params).locale);
  const challenges = listPublishedChallenges(locale);
  const ecosystemCount = new Set(challenges.map((c) => c.ecosystem)).size;
  const languageCount = new Set(challenges.map((c) => c.language)).size;
  const securityCount = challenges.filter((c) => c.is_security_mission).length;
  const serverDateIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 lg:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Compass className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            {t("challenges.page.eyebrow")}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            {rich("challenges.page.title", {
              accent: (children) => (
                <span className="text-blue-700 dark:text-cyan-300">{children}</span>
              ),
            })}
          </h1>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>{t("challenges.page.stats.challenges")}</dt>
            <dd>{challenges.length}</dd>
          </div>
          <div>
            <dt>{t("challenges.page.stats.blockchains")}</dt>
            <dd>{ecosystemCount}</dd>
          </div>
          <div>
            <dt>{t("challenges.page.stats.languages")}</dt>
            <dd>{languageCount}</dd>
          </div>
          <div>
            <dt>{t("challenges.page.stats.securityMissions")}</dt>
            <dd>{securityCount}</dd>
          </div>
        </dl>
      </header>

      <GuestNotice />

      <ChallengeCatalogueClient
        serverDateIso={serverDateIso}
        initialChallenges={challenges.map((c) => ({
          slug: c.slug,
          title: c.title,
          description: c.description,
          ecosystem: c.ecosystem,
          language: c.language,
          difficulty: c.difficulty,
          category: c.category,
          tags: c.tags,
          is_security_mission: c.is_security_mission,
          max_points: c.scoring.max_points,
          estimated_minutes: c.estimated_minutes,
          language_variants_count: c.language_variants?.length ?? 0,
        }))}
      />

      <LearnGuide
        title={t(LEARN_GUIDE_TITLE_KEY)}
        stepLabel={(n) => t(LEARN_GUIDE_STEP_KEY, { number: n })}
        steps={[
          {
            icon: BookOpen,
            title: t("challenges.guide.read.title"),
            text: t("challenges.guide.read.text"),
          },
          {
            icon: Code2,
            title: t("challenges.guide.write.title"),
            text: t("challenges.guide.write.text"),
          },
          {
            icon: FlaskConical,
            title: t("challenges.guide.run.title"),
            text: t("challenges.guide.run.text"),
          },
          { icon: Lightbulb, title: t("challenges.guide.hints.title"), text: t(HINTS_STEP_KEY) },
          { icon: KeyRound, title: t("challenges.guide.solution.title"), text: t(SOLUTION_STEP_KEY) },
        ]}
      />
    </div>
  );
}
