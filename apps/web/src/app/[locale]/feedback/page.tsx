import type { Metadata } from "next";
import { Container, DarkBand, PageHero } from "@/components/marketing/blocks";
import { FeedbackForm } from "@/components/feedback-form";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Feedback & Bug Reports",
  description:
    "Report a platform issue, suggest an engineering feature, or share feedback directly with the Consinzo team.",
  path: "/feedback",
});

export default function FeedbackPage() {
  return (
    <DarkBand>
      <PageHero
        eyebrow="Feedback"
        title={
          <>
            Found a bug? Have an <span className="cz-gradient-text">idea</span>?
          </>
        }
        lead="Tell us what broke or what would make the platform better. It takes a minute and goes straight to the team."
      />
      <Container className="pb-24">
        <div className="max-w-2xl">
          <FeedbackForm />
        </div>
      </Container>
    </DarkBand>
  );
}
