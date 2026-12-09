import type { Metadata } from "next";
import { BookOpen, Code2, Compass, FlaskConical, KeyRound, Lightbulb } from "lucide-react";
import { pageMetadata } from "@/lib/site";
import { listPublishedChallenges } from "@/lib/challenges";
import { ChallengeCatalogueClient } from "@/components/challenge-catalogue";
import { GuestNotice } from "@/components/guest-notice";
import { HINTS_STEP_TEXT, LearnGuide, SOLUTION_STEP_TEXT } from "@/components/learn-guide";

export const metadata: Metadata = pageMetadata({
  title: "SolveDeck — Coding Challenges",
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
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 lg:px-6">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl">
          <div className="cz-page-eyebrow">
            <Compass className="h-3.5 w-3.5" />
            SolveDeck
          </div>
          <h1 className="cz-page-title mt-2">
            Pick a problem. <b>Write the code.</b>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            New to a language? Start with the problem solving basics at the top: pure logic, no
            blockchain needed. Then move on to real smart contracts. Every answer is run and
            tested for real.
          </p>
        </div>

        <dl className="cz-figures">
          <div>
            <dt>challenges</dt>
            <dd>{challenges.length}</dd>
          </div>
          <div>
            <dt>blockchains</dt>
            <dd>{ecosystemCount}</dd>
          </div>
          <div>
            <dt>languages</dt>
            <dd>{languageCount}</dd>
          </div>
          <div>
            <dt>security missions</dt>
            <dd>{securityCount}</dd>
          </div>
        </dl>
      </header>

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
          estimated_minutes: c.estimated_minutes,
          language_variants_count: c.language_variants?.length ?? 0,
        }))}
      />

      <LearnGuide
        steps={[
          {
            icon: BookOpen,
            title: "Read the task",
            text: "Open a challenge. Its description says what to build, in plain steps.",
          },
          {
            icon: Code2,
            title: "Write your code",
            text: "Press Solve. The editor opens in your browser with a starter file.",
          },
          {
            icon: FlaskConical,
            title: "Run the tests",
            text: "Run checks your code. Fix what fails, run again, then Submit for points.",
          },
          { icon: Lightbulb, title: "Stuck? Use hints", text: HINTS_STEP_TEXT },
          { icon: KeyRound, title: "See the solution", text: SOLUTION_STEP_TEXT },
        ]}
      />
    </div>
  );
}
