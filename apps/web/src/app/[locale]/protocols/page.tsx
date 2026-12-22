import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "@/i18n/link";
import React from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code2,
  KeyRound,
  Layers,
  Lightbulb,
  SlidersHorizontal,
} from "lucide-react";
import { HINTS_STEP_KEY, LearnGuide, SOLUTION_STEP_KEY } from "@/components/learn-guide";
import { Badge, Card } from "@consinzo/ui";
import { ProtocolSimulators } from "@/components/protocol-simulators";
import { ProtocolInternalsLab } from "@/components/protocol-internals-lab";
import { PROTOCOL_LABS } from "@/lib/knowledge";
import { getI18n } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("explore.meta.protocols.title"),
    description: t("explore.meta.protocols.description"),
    path: "/protocols",
    locale,
  });
}

export default async function ProtocolsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { t, rich } = await getI18n((await params).locale);
  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 lg:px-6">
      <header className="space-y-6">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <Layers className="h-3.5 w-3.5" />
            {t("explore.protocols.eyebrow")}
          </div>
          <h1 className="cz-page-title mt-2">
            {rich("explore.protocols.title", { b: (c) => <b>{c}</b> })}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {t("explore.protocols.intro")}
          </p>
        </div>

        <LearnGuide
          stepLabel={(n) => t("academy.guide.step", { number: n })}
          title={t("explore.protocols.guide.title")}
          steps={[
            {
              icon: SlidersHorizontal,
              title: t("explore.protocols.guide.playTitle"),
              text: t("explore.protocols.guide.playText"),
            },
            {
              icon: BookOpen,
              title: t("explore.protocols.guide.readTitle"),
              text: t("explore.protocols.guide.readText"),
            },
            {
              icon: Code2,
              title: t("explore.protocols.guide.buildTitle"),
              text: t("explore.protocols.guide.buildText"),
            },
            {
              icon: Lightbulb,
              title: t("explore.protocols.guide.hintsTitle"),
              text: t(HINTS_STEP_KEY),
            },
            {
              icon: KeyRound,
              title: t("explore.protocols.guide.solutionTitle"),
              text: t(SOLUTION_STEP_KEY),
            },
          ]}
        />
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">{t("explore.protocols.simulators.title")}</h2>
          <p className="cz-section-lead">{t("explore.protocols.simulators.lead")}</p>
        </div>
        <ProtocolSimulators />
        <ProtocolInternalsLab />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">{t("explore.protocols.labs.title")}</h2>
          <p className="cz-section-lead">{t("explore.protocols.labs.lead")}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PROTOCOL_LABS.map((lab) => (
            <Card
              key={lab.slug}
              className="cz-ctile"
              style={{ "--tier": "#22d3ee" } as React.CSSProperties}
            >
              <span className="cz-ctile-rail" aria-hidden />
              <div className="cz-pop">
                <Badge tone="blue">{lab.category}</Badge>
              </div>
              <h3 className="cz-ctile-title cz-pop-lg mt-3">{lab.title}</h3>
              <p className="cz-pop mt-1.5 text-xs leading-relaxed text-zinc-600">{lab.summary}</p>

              <div className="cz-pop mt-4">
                <div className="text-xs font-semibold text-zinc-900">
                  {t("explore.protocols.labs.steps")}
                </div>
                <ol className="mt-2 list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-zinc-700">
                  {lab.architectureSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <details className="cz-pop group mb-4 mt-4">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-zinc-900 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-500 transition-transform group-open:rotate-180" />
                  {t("explore.protocols.labs.invariants", { count: lab.invariants.length })}
                </summary>
                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-zinc-700">
                  {lab.invariants.map((inv, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{inv}</span>
                    </li>
                  ))}
                </ul>
              </details>

              {lab.linkedChallengeSlug && (
                <div className="cz-ctile-foot cz-pop">
                  <Link
                    href={`/challenges/${lab.linkedChallengeSlug}`}
                    className="cz-mini cz-mini-ghost"
                  >
                    <BookOpen className="h-3 w-3" />
                    {t("explore.protocols.labs.readTask")}
                  </Link>
                  <Link
                    href={`/workspace/${lab.linkedChallengeSlug}`}
                    className="cz-mini cz-mini-solid"
                  >
                    <Code2 className="h-3 w-3" />
                    {t("explore.protocols.labs.buildIt")}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
