import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { pageMetadata } from "@/lib/site";
import { listPublishedChallenges } from "@/lib/challenges";
import { ChallengeCatalogueClient } from "@/components/challenge-catalogue";
import { GuestNotice } from "@/components/guest-notice";

export const metadata: Metadata = pageMetadata({
  title: "SolveDeck — Engineering Workspace",
  description:
    "Browse validated smart-contract and protocol engineering challenges across Solidity, TypeScript, Rust, Move, and more. Filter by difficulty, ecosystem, language, and category, then solve in SolveDeck.",
  path: "/challenges",
});

export default function ChallengesPage() {
  const challenges = listPublishedChallenges();
  const ecosystemCount = new Set(challenges.map((c) => c.ecosystem)).size;
  const languageCount = new Set(challenges.map((c) => c.language)).size;
  const securityCount = challenges.filter((c) => c.is_security_mission).length;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-blue-700 dark:text-cyan-400">
            <Compass className="h-3.5 w-3.5" />
            CONSINZO SolveDeck
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950">
            SolveDeck
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Pick a challenge, write the contract, run the tests. Your code is compiled and checked
            for real.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5">
            <dt className="text-[11px] text-zinc-500">Challenges</dt>
            <dd className="font-mono text-lg font-semibold text-zinc-950">{challenges.length}</dd>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5">
            <dt className="text-[11px] text-zinc-500">Ecosystems</dt>
            <dd className="font-mono text-lg font-semibold text-zinc-950">{ecosystemCount}</dd>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5">
            <dt className="text-[11px] text-zinc-500">Languages</dt>
            <dd className="font-mono text-lg font-semibold text-zinc-950">{languageCount}</dd>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5">
            <dt className="text-[11px] text-zinc-500">Security Labs</dt>
            <dd className="font-mono text-lg font-semibold text-zinc-950">{securityCount}</dd>
          </div>
        </dl>
      </div>

      <GuestNotice />

      <ChallengeCatalogueClient
        initialChallenges={challenges.map((c) => ({
          slug: c.slug,
          title: c.title,
          description: c.description,
          ecosystem: c.ecosystem,
          language: c.language,
          difficulty: c.difficulty,
          category: c.category,
          tags: c.tags,
          is_security_mission: c.is_security_mission,
          max_points: c.scoring.max_points,
          language_variants_count: c.language_variants?.length ?? 0,
        }))}
      />
    </div>
  );
}
