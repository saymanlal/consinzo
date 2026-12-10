import type { Metadata } from "next";
import { BookOpen, Code2, Compass, FlaskConical, KeyRound, Lightbulb } from "lucide-react";
import { pageMetadata } from "@/lib/site";
import { listPublishedChallenges } from "@/lib/challenges";
import { ChallengeCatalogueClient } from "@/components/challenge-catalogue";
import { GuestNotice } from "@/components/guest-notice";
import { HINTS_STEP_TEXT, LearnGuide, SOLUTION_STEP_TEXT } from "@/components/learn-guide";

export const metadata: Metadata = pageMetadata({
  title: "SolveDeck — Smart Contract Coding Challenges",
  description:
    "Practice smart-contract engineering across Solidity, Rust, Move, TypeScript, and Cairo with real compiler execution and server-verified hidden test suites.",
  path: "/challenges",
  keywords: ["SolveDeck", "Solidity challenges", "Foundry coding challenges", "Web3 coding practice"],
});

export default function ChallengesPage() {
  const challenges = listPublishedChallenges();
  const ecosystemCount = new Set(challenges.map((c) => c.ecosystem)).size;
  const languageCount = new Set(challenges.map((c) => c.language)).size;
  const securityCount = challenges.filter((c) => c.is_security_mission).length;
  const serverDateIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 lg:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Compass className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            SolveDeck Workbench
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            Pick a problem. <span className="text-blue-700 dark:text-cyan-300">Write real code.</span>
          </h1>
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
        serverDateIso={serverDateIso}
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
