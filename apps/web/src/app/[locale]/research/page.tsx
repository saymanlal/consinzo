import type { Metadata } from "next";
import Link from "@/i18n/link";
import { ArrowRight, BookOpen, FlaskConical, Shield } from "lucide-react";
import { CommercialInquiryForm } from "@/components/commercial-inquiry-form";
import { Container, DarkBand, PageHero, SectionHeading } from "@/components/marketing/blocks";
import { KNOWLEDGE_ENTRIES, PROTOCOL_LABS } from "@/lib/knowledge";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Research",
  description:
    "CONSINZO Research: protocol engineering studies, smart contract security benchmarks, and multi-VM architecture analysis.",
  path: "/research",
});

export default function ResearchPage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="CONSINZO Research"
        title={
          <>
            Reproducible protocol &amp;{" "}
            <span className="cz-gradient-text">security research</span>
          </>
        }
        lead="Technical studies, interactive protocol simulators, and empirical smart contract security references grounded in executable test suites."
      />

      <Container className="pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="cz-card p-6">
            <FlaskConical className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              {PROTOCOL_LABS.length} Protocol Labs
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Interactive AMM, ERC-4626 vault, Dutch auction, and flash-loan invariant labs.
            </p>
            <Link href="/protocols" className="mt-4 inline-flex items-center gap-1.5 text-xs text-cyan-400">
              Open Protocol Lab <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="cz-card p-6">
            <BookOpen className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              {KNOWLEDGE_ENTRIES.length} Technical References
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Deep-dive architecture notes across EVM, NEAR, Solana, Move, and ZK circuits.
            </p>
            <Link href="/knowledge" className="mt-4 inline-flex items-center gap-1.5 text-xs text-cyan-400">
              Explore Knowledge Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="cz-card p-6">
            <Shield className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Security Benchmarks</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Executable exploit-and-patch reproductions across DeFi, bridges, and governance.
            </p>
            <Link href="/security" className="mt-4 inline-flex items-center gap-1.5 text-xs text-cyan-400">
              Open Security Arena <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Container>

      <Container className="pb-24">
        <SectionHeading
          eyebrow="Sponsored Research"
          title="Collaborate on protocol benchmarks or technical reports"
        />
        <div className="mt-6">
          <CommercialInquiryForm
            defaultType="research"
            heading="Research &amp; Benchmark Inquiry"
            subheading="Propose a protocol benchmark, security study, or custom simulation environment."
          />
        </div>
      </Container>
    </DarkBand>
  );
}
