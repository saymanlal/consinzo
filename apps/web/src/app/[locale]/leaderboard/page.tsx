import type { Metadata } from "next";
import { Container, DarkBand, PageHero } from "@/components/marketing/blocks";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { getI18n } from "@/i18n/server";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("dashboard.meta.leaderboard.title"),
    description: t("dashboard.meta.leaderboard.description"),
    path: "/leaderboard",
    locale,
  });
}

export default async function LeaderboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { t, rich } = await getI18n((await params).locale);
  return (
    <DarkBand>
      <PageHero
        eyebrow={t("dashboard.leaderboard.hero.eyebrow")}
        title={rich("dashboard.leaderboard.hero.title", {
          accent: (chunks) => <span className="cz-gradient-text">{chunks}</span>,
        })}
        lead={t("dashboard.leaderboard.hero.lead")}
      />
      <Container className="pb-24">
        <LeaderboardBoard />
      </Container>
    </DarkBand>
  );
}
