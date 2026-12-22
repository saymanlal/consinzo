import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Award, ShieldCheck, UserCheck } from "lucide-react";
import { CommercialInquiryForm } from "@/components/commercial-inquiry-form";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { getLeaderboardEntries } from "@/lib/data-adapter";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Talent",
  description:
    "Evidence-backed blockchain developer profiles and technical assessments. Skills are earned through verified execution, never purchased.",
  path: "/talent",
});

export const dynamic = "force-dynamic";

export default async function TalentPage() {
  const leaders = (await getLeaderboardEntries("overall")).slice(0, 12);

  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Talent"
        title={
          <>
            Engineering skill proven by{" "}
            <span className="cz-gradient-text">verified code</span>
          </>
        }
        lead="Every developer profile on CONSINZO reflects real challenge completions, hidden-suite passes, and security labs. Proficiency cannot be bought."
      />

      <Container className="pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="cz-card p-6">
            <UserCheck className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Public Developer Portfolios</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Shareable engineering profiles (/u/username) showing verified points, solved tiers, and
              security missions.
            </p>
          </div>
          <div className="cz-card p-6">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">No Paid Rankings</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Rankings and badges are computed strictly from server-side hidden test evaluations.
            </p>
          </div>
          <div className="cz-card p-6">
            <Award className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Privacy First</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Employers see only public profile metrics; private code submissions remain confidential.
            </p>
          </div>
        </div>
      </Container>

      <Container className="pb-16">
        <SectionHeading
          eyebrow="Verified Leaderboard"
          title="Active public developer profiles"
        />
        {leaders.length === 0 ? (
          <div className="cz-card mt-5 p-6 text-sm text-zinc-400">
            No public developer profiles have earned verified points in this environment yet.{" "}
            <Link href="/challenges" className="text-cyan-400 underline">
              Solve a challenge
            </Link>{" "}
            to appear on the verified leaderboard.
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {leaders.map((entry, idx) => (
              <Link
                key={entry.username}
                href={`/u/${entry.username}`}
                className="cz-card flex items-center justify-between p-4 transition hover:border-cyan-400/40"
              >
                <div>
                  <div className="text-sm font-semibold text-white">
                    #{idx + 1} {entry.displayName}
                  </div>
                  <div className="font-mono text-xs text-zinc-400">@{entry.username}</div>
                </div>
                <div className="text-right font-mono text-xs">
                  <div className="text-cyan-300">{entry.totalPoints} pts</div>
                  <div className="text-zinc-500">{entry.challengesCompleted} solved</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Container>

      <Container className="pb-24">
        <CommercialInquiryForm
          defaultType="talent"
          heading="Hire or Assess Blockchain Engineers"
          subheading="Request access to private candidate assessments or talent discovery."
        />
      </Container>
    </DarkBand>
  );
}
