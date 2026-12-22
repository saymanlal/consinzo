import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Award, BookOpen, GraduationCap, Layers, Trophy, Users } from "lucide-react";
import { CommercialInquiryForm } from "@/components/commercial-inquiry-form";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Institutions & Universities",
  description:
    "Blockchain engineering curriculum, automated contract grading, faculty dashboards, and placement-ready portfolios for universities and technical institutions.",
  path: "/institutions",
});

const FEATURES = [
  {
    icon: GraduationCap,
    title: "Structured Academic Cohorts",
    text: "Run semester-long or bootcamp blockchain engineering courses with progressive difficulty tiers.",
  },
  {
    icon: BookOpen,
    title: "Automated Practical Grading",
    text: "Students write real Solidity and NEAR TypeScript contracts evaluated against deterministic public and hidden tests.",
  },
  {
    icon: Trophy,
    title: "Inter-University Competitions",
    text: "Host campus hackathons and security sprints using CONSINZO's built-in organizer and leaderboard engine.",
  },
  {
    icon: Award,
    title: "Placement-Ready Portfolios",
    text: "Graduates earn verifiable public portfolios (/u/username) backed by real completed challenges and security labs.",
  },
  {
    icon: Layers,
    title: "Multi-Ecosystem Curriculum",
    text: "Expose students to EVM, Solana, Move, Starknet, NEAR, and Cardano architectures in one place.",
  },
  {
    icon: Users,
    title: "Faculty & Department Visibility",
    text: "Track cohort completion, common pitfalls, and assessment readiness across student groups.",
  },
];

export default function InstitutionsPage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Institutions"
        title={
          <>
            University &amp; campus{" "}
            <span className="cz-gradient-text">blockchain engineering</span>
          </>
        }
        lead="Equip computer science departments, blockchain clubs, and technical institutes with hands-on smart contract labs and verifiable student portfolios."
      />

      <Container className="pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="cz-card p-6">
                <Icon className="h-5 w-5 text-cyan-400" />
                <h2 className="mt-4 text-base font-semibold text-white">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.text}</p>
              </div>
            );
          })}
        </div>
      </Container>

      <Container className="grid gap-10 pb-24 lg:grid-cols-5 lg:gap-12">
        <div className="space-y-4 lg:col-span-2">
          <SectionHeading
            eyebrow="Academic Pilots"
            title="Partner for a university pilot"
          />
          <p className="text-sm leading-relaxed text-zinc-400">
            We collaborate with universities, faculty leads, and student blockchain chapters to run
            practical engineering cohorts and campus competitions.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/academy" className="cz-btn cz-btn-ghost">
              Explore Academy Tracks
            </Link>
            <Link href="/competitions" className="cz-btn cz-btn-ghost">
              View Competitions
            </Link>
          </div>
        </div>
        <div className="lg:col-span-3">
          <CommercialInquiryForm
            defaultType="institutional"
            heading="Request an Institutional Cohort Pilot"
            subheading="Share your department, student chapter, or training program details."
            ecosystemPlaceholder="e.g., Solidity, NEAR, Multi-ecosystem CS101"
          />
        </div>
      </Container>
    </DarkBand>
  );
}
