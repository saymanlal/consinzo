import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Cpu, Layers, ShieldCheck, Trophy } from "lucide-react";
import { ECOSYSTEM_REGISTRY, SUPPORT_LEVEL_LABELS } from "@consinzo/ecosystem-registry";
import { CommercialInquiryForm } from "@/components/commercial-inquiry-form";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Ecosystem Grants & Sponsored Sprints",
  description:
    "Partner with Consinzo for Layer-1 and Layer-2 developer onboarding, custom security labs, anti-plagiarism hackathons, and university cohorts.",
  path: "/partnerships",
});

const OFFERINGS = [
  {
    icon: Cpu,
    title: "Verified Ecosystem Onboarding",
    text: "Dedicated Academy paths, SolveDeck challenge packs, and honest toolchain capability integration.",
  },
  {
    icon: ShieldCheck,
    title: "Ecosystem Security Labs",
    text: "Teach developers the exact failure modes of your VM—reentrancy, PDA/account validation, Move abilities, or async callbacks.",
  },
  {
    icon: Trophy,
    title: "Sponsored Engineering Sprints",
    text: "Run auditable coding and security competitions with hidden-suite evaluation instead of subjective hackathon judging.",
  },
  {
    icon: Layers,
    title: "University & Campus Activation",
    text: "Bring your protocol's developer stack into university engineering cohorts with measurable completion metrics.",
  },
];

export default function PartnershipsPage() {
  const activeEcosystems = ECOSYSTEM_REGISTRY.filter((e) => e.supportLevel >= 3);

  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Ecosystem Programs"
        title={
          <>
            Tailored developer onboarding,{" "}
            <span className="cz-gradient-text">not logo walls</span>
          </>
        }
        lead="We build ecosystem-specific learning paths, security labs, and verifiable competitions tailored to your VM and developer bottlenecks."
      />

      <Container className="pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OFFERINGS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="cz-card p-6">
                <Icon className="h-5 w-5 text-cyan-400" />
                <h2 className="mt-4 text-base font-semibold text-white">{item.title}</h2>
                <p className="mt-2 text-sm text-zinc-400">{item.text}</p>
              </div>
            );
          })}
        </div>
      </Container>

      <Container className="pb-16">
        <SectionHeading
          eyebrow="Verified Foundation"
          title="Current execution-capable ecosystems"
        />
        <p className="mt-2 text-sm text-zinc-400">
          We never display an organization as an official partner without authorization. Below are
          the ecosystems currently verified at Support Level 3+ in our technical registry.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeEcosystems.map((eco) => (
            <Link
              key={eco.id}
              href={`/ecosystems/${eco.id}`}
              className="cz-card p-4 transition hover:border-cyan-400/40"
            >
              <div className="text-sm font-semibold text-white">{eco.name}</div>
              <div className="mt-1 font-mono text-xs text-cyan-300">
                L{eco.supportLevel} · {SUPPORT_LEVEL_LABELS[eco.supportLevel].name}
              </div>
            </Link>
          ))}
        </div>
      </Container>

      <Container className="pb-24">
        <CommercialInquiryForm
          defaultType="ecosystem_partnership"
          heading="Propose an Ecosystem Program"
          subheading="Share your ecosystem, target developer milestones, and timeline."
          ecosystemPlaceholder="e.g., Arbitrum, Solana, Stellar, Starknet, Sui"
        />
      </Container>
    </DarkBand>
  );
}
