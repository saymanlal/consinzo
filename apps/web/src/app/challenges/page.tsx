import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Compass, Cpu, Layers, Shield, Sparkles, Trophy } from "lucide-react";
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
  const multiLanguageCount = challenges.filter(
    (c) => (c.language_variants?.length ?? 0) > 0
  ).length;
  const beginnerCount = challenges.filter((c) => c.difficulty === "beginner").length;

  const quickRoutes = [
    {
      href: "/challenges?difficulty=beginner&sort=easiest",
      icon: Sparkles,
      title: "Beginner Route",
      detail: `${beginnerCount} entry-level exercises`,
    },
    {
      href: "/challenges?kind=security",
      icon: Shield,
      title: "Security Exercises",
      detail: `${securityCount} exploit & patch labs`,
    },
    {
      href: "/challenges?kind=multi-language",
      icon: Layers,
      title: "Multi-Language",
      detail: `${multiLanguageCount} cross-runtime variants`,
    },
    {
      href: "/ecosystems",
      icon: Cpu,
      title: "Explore Ecosystems",
      detail: `${ecosystemCount} active networks`,
    },
    {
      href: "/academy",
      icon: BookOpen,
      title: "Learning Paths",
      detail: "Structured tracks",
    },
    {
      href: "/competitions",
      icon: Trophy,
      title: "Competitions",
      detail: "Timed engineering sprints",
    },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-blue-700 dark:text-cyan-400">
            <Compass className="h-3.5 w-3.5" />
            CONSINZO SolveDeck
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950">
            SolveDeck Engineering Workspace
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Validated smart contract and protocol engineering challenges with starter projects,
            real compiler diagnostics, public test suites, and server-isolated evaluation.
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {quickRoutes.map((route) => {
          const Icon = route.icon;
          return (
            <Link
              key={route.title}
              href={route.href}
              className="group rounded-lg border border-zinc-200 bg-white p-3.5 transition-colors hover:border-zinc-400"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-950">
                <Icon className="h-3.5 w-3.5 text-blue-700 dark:text-cyan-400" />
                {route.title}
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">{route.detail}</p>
            </Link>
          );
        })}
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
