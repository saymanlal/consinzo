import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { GraduationCap } from "lucide-react";
import { AcademyTracks } from "@/components/academy-tracks";
import { ACADEMY_COURSES } from "@/lib/academy";

export const metadata: Metadata = pageMetadata({
  title: "Academy Learning Tracks",
  description:
    "Structured engineering courses from programming foundations to Solidity, NEAR, cross-language architecture, DeFi protocols, and smart-contract security.",
  path: "/academy",
});

export default function AcademyPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
          <GraduationCap className="h-4 w-4 text-blue-700" />
          Developer Academy
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Structured Engineering Courses &amp; Learning Paths
        </h1>
        <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
          Progress through prerequisite-ordered modules with lessons, interactive knowledge checks,
          and hands-on SolveDeck challenges. Course completion is awarded exclusively from
          server-verified challenge passes.
        </p>
      </div>

      <AcademyTracks courses={ACADEMY_COURSES} />
    </div>
  );
}
