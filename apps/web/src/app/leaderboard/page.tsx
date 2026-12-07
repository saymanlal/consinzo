import type { Metadata } from "next";
import { Container, DarkBand, PageHero } from "@/components/marketing/blocks";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Leaderboard",
  description:
    "Daily, weekly, monthly and yearly standings of developers on CONSINZO, ranked by points from server-verified challenge passes.",
  path: "/leaderboard",
});

export default function LeaderboardPage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="Leaderboard"
        title={
          <>
            Verified developer <span className="cz-gradient-text">standings</span>
          </>
        }
        lead="Points come only from solutions that passed the hidden tests on our servers. Pick a time range to see who is ahead."
      />
      <Container className="pb-24">
        <LeaderboardBoard />
      </Container>
    </DarkBand>
  );
}
