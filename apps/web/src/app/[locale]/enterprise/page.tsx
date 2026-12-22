import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Building2, CheckCircle2, Code2, Lock, ShieldCheck, Users } from "lucide-react";
import { CommercialInquiryForm } from "@/components/commercial-inquiry-form";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Enterprise Security Labs & Assessments",
  description:
    "Private smart contract technical assessments, organization workspaces, security training, and custom blockchain engineering labs for teams and audit firms.",
  path: "/enterprise",
});

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: "Private Technical Assessments",
    text: "Evaluate Solidity, NEAR, and security candidates against hidden adversarial test suites instead of trivia quizzes.",
  },
  {
    icon: Building2,
    title: "Organization Workspaces",
    text: "Dedicated company workspaces with role-based access, private challenges, and auditable submission logs.",
  },
  {
    icon: Lock,
    title: "Security & Audit Readiness",
    text: "Train protocol engineers and junior auditors on real exploit-and-patch labs across reentrancy, oracle manipulation, and access control.",
  },
  {
    icon: Code2,
    title: "Multi-Ecosystem Coverage",
    text: "Assess across EVM (Ethereum, Base, Arbitrum, BNB) and non-EVM architectures with honest capability reporting.",
  },
  {
    icon: Users,
    title: "Team Benchmarks & Analytics",
    text: "Track completion, gas efficiency, and security invariant coverage across engineering cohorts.",
  },
  {
    icon: CheckCircle2,
    title: "API & Custom Integration",
    text: "Integrate assessment results and challenge orchestration into your internal hiring or training workflows.",
  },
];

export default function EnterprisePage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Enterprise"
        title={
          <>
            Assess and train blockchain engineers with{" "}
            <span className="cz-gradient-text">real execution</span>
          </>
        }
        lead="Purpose-built for protocol teams, smart contract audit firms, Web3 startups, and engineering organizations."
      />

      <Container className="pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item) => {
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
            eyebrow="Pilot Program"
            title="Launch an enterprise assessment pilot"
          />
          <p className="text-sm leading-relaxed text-zinc-400">
            Start with a focused pilot for candidate screening or internal security training. Every
            inquiry is reviewed directly by our founding team.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/pricing" className="cz-btn cz-btn-ghost">
              View Plans &amp; Pricing
            </Link>
            <Link href="/talent" className="cz-btn cz-btn-ghost">
              Explore CONSINZO Talent
            </Link>
          </div>
        </div>
        <div className="lg:col-span-3">
          <CommercialInquiryForm
            defaultType="enterprise"
            heading="Request an Enterprise Pilot or Demo"
            subheading="Tell us about your engineering stack, hiring volume, or security training goals."
          />
        </div>
      </Container>
    </DarkBand>
  );
}
