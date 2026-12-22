import type { Metadata } from "next";
import { FounderDashboard } from "@/components/founder-dashboard";
import { Container, DarkBand, PageHero } from "@/components/marketing/blocks";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Founder Operating Dashboard",
  description: "Private CONSINZO founder operating view across product, inquiries, funding, and pipeline.",
  path: "/founder",
});

export default function FounderPage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="Founder OS"
        title={
          <>
            Company <span className="cz-gradient-text">operations</span>
          </>
        }
        lead="Live product telemetry, commercial inquiries, funding intelligence, and B2B pipeline."
      />
      <Container className="pb-24">
        <FounderDashboard />
      </Container>
    </DarkBand>
  );
}
