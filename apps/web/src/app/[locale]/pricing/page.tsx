import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Check } from "lucide-react";
import { Container, DarkBand, PageHero } from "@/components/marketing/blocks";
import { listSubscriptionPlans } from "@/lib/company-adapter";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Plans & Pricing",
  description:
    "Community free access alongside Professional, Teams, Enterprise, and Institutional plans for smart contract engineering and security teams.",
  path: "/pricing",
});

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  let plans: Awaited<ReturnType<typeof listSubscriptionPlans>> = [];
  let loadError = false;
  try {
    plans = await listSubscriptionPlans();
  } catch {
    loadError = true;
  }

  return (
    <DarkBand>
      <PageHero
        eyebrow="Plans & Licensing"
        title={
          <>
            Built for developers,{" "}
            <span className="cz-gradient-text">sustainable for teams</span>
          </>
        }
        lead="Ordinary learning and public challenges remain free. Commercial plans fund isolated execution, private assessments, and institutional programs."
      />

      <Container className="pb-24">
        {loadError ? (
          <div className="mb-8 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-6 text-sm text-amber-200">
            Subscription plans are temporarily unavailable because persistent storage could not be
            reached. Please try again shortly or{" "}
            <Link href="/enterprise" className="underline underline-offset-4">
              contact us directly
            </Link>
            .
          </div>
        ) : null}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isCustom = plan.billingMode === "custom_contract";
            const isFree = plan.billingMode === "free";
            const ctaHref =
              plan.tier === "institutional"
                ? "/institutions"
                : isCustom
                  ? "/enterprise"
                  : isFree
                    ? "/challenges"
                    : "/enterprise";
            const ctaLabel =
              plan.tier === "institutional"
                ? "Request Institutional Pilot"
                : isCustom
                  ? "Contact Sales"
                  : isFree
                    ? "Start Practicing Free"
                    : "Request Early Access";

            return (
              <div key={plan.slug} className="cz-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] uppercase text-cyan-300">
                      {plan.tier}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-400">{plan.tagline}</p>

                  <div className="mt-5 border-y border-white/10 py-4">
                    {isFree ? (
                      <div className="font-mono text-2xl font-semibold text-white">$0</div>
                    ) : plan.monthlyPriceUsd !== null ? (
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-2xl font-semibold text-white">
                          ${plan.monthlyPriceUsd}
                        </span>
                        <span className="text-xs text-zinc-400">
                          / month {plan.annualPriceUsd ? `($${plan.annualPriceUsd}/yr)` : ""}
                        </span>
                      </div>
                    ) : (
                      <div className="font-mono text-xl font-semibold text-white">
                        Custom Contract
                      </div>
                    )}
                  </div>

                  <ul className="mt-5 space-y-2.5">
                    {plan.entitlements.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-zinc-300">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href={ctaHref} className="cz-btn cz-btn-primary mt-6 w-full justify-center">
                  {ctaLabel}
                </Link>
              </div>
            );
          })}
        </div>
      </Container>
    </DarkBand>
  );
}
