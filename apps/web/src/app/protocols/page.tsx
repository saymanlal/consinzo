import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "next/link";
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
import { HINTS_STEP_TEXT, LearnGuide, SOLUTION_STEP_TEXT } from "@/components/learn-guide";
import { Badge, Card } from "@consinzo/ui";
import { ProtocolSimulators } from "@/components/protocol-simulators";
import { ProtocolInternalsLab } from "@/components/protocol-internals-lab";
import { PROTOCOL_LABS } from "@/lib/knowledge";

export const metadata: Metadata = pageMetadata({
  title: "Protocol Labs & DeFi Invariants",
  description:
    "Interactive simulators and invariant verification labs for constant-product AMMs, ERC-4626 vaults, Dutch auctions, and EIP-3156 flash loans.",
  path: "/protocols",
});

export default function ProtocolsPage() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 lg:px-6">
      <header className="space-y-6">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <Layers className="h-3.5 w-3.5" />
            Protocol Lab
          </div>
          <h1 className="cz-page-title mt-2">
            See how DeFi works. <b>Then build it.</b>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            DeFi means financial apps that run as code on a blockchain: swaps, savings vaults,
            auctions, loans. Here you change the numbers and watch what happens. No code needed
            until you want to build one.
          </p>
        </div>

        <LearnGuide
          steps={[
            {
              icon: SlidersHorizontal,
              title: "Play with a model",
              text: "Pick a simulator below and drag the sliders. The results update as you move.",
            },
            {
              icon: BookOpen,
              title: "Read how it works",
              text: "Each protocol further down lists its steps and the rules it must never break.",
            },
            {
              icon: Code2,
              title: "Build it yourself",
              text: "Press Build it to open the matching challenge in the editor, then run the tests.",
            },
            { icon: Lightbulb, title: "Stuck? Use hints", text: HINTS_STEP_TEXT },
            { icon: KeyRound, title: "See the solution", text: SOLUTION_STEP_TEXT },
          ]}
        />
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">1. Try the simulators</h2>
          <p className="cz-section-lead">
            These are small working models. Nothing here costs money or touches a real blockchain.
          </p>
        </div>
        <ProtocolSimulators />
        <ProtocolInternalsLab />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">2. Learn a protocol, then build it</h2>
          <p className="cz-section-lead">
            Each tile explains one protocol in order, then links to a challenge where you write it.
          </p>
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
                <div className="text-xs font-semibold text-zinc-900">How it works, step by step</div>
                <ol className="mt-2 list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-zinc-700">
                  {lab.architectureSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <details className="cz-pop group mb-4 mt-4">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-zinc-900 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-500 transition-transform group-open:rotate-180" />
                  Rules it must never break ({lab.invariants.length})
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
                    Read task
                  </Link>
                  <Link
                    href={`/workspace/${lab.linkedChallengeSlug}`}
                    className="cz-mini cz-mini-solid"
                  >
                    <Code2 className="h-3 w-3" />
                    Build it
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
