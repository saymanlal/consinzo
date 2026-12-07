import { NextResponse } from "next/server";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { getUserCourseSummaries } from "@/lib/academy-progress";
import { getSessionUser } from "@/lib/auth";
import { getPublishedChallenges } from "@/lib/challenges";
import { getUserDashboardState } from "@/lib/data-adapter";

const LEVELS = ["beginner", "easy", "normal", "intermediate", "hard", "legend"] as const;

/**
 * Figures for the dashboard charts: what the developer has solved by level, by blockchain
 * and by kind (challenge or bug bounty), plus where they stand in every course.
 */
export async function GET() {
  const session = await getSessionUser().catch(() => null);
  if (!session) return NextResponse.json({ signedIn: false }, { status: 200 });

  const [state, courses] = await Promise.all([
    getUserDashboardState(session.id),
    getUserCourseSummaries(session.id),
  ]);
  const passed = new Set(state.unlocks.filter((u) => u.passed).map((u) => u.challengeSlug));
  const solved = getPublishedChallenges().filter((c) => passed.has(c.slug));

  const byLevel = LEVELS.map((level) => ({
    level,
    count: solved.filter((c) => c.difficulty === level).length,
  }));
  const names = new Map<string, string>(ECOSYSTEM_REGISTRY.map((e) => [e.id, e.name]));
  const ecoCounts = new Map<string, number>();
  for (const c of solved) ecoCounts.set(c.ecosystem, (ecoCounts.get(c.ecosystem) ?? 0) + 1);
  const byEcosystem = [...ecoCounts.entries()]
    .map(([id, count]) => ({ id, name: names.get(id) ?? id, count }))
    .sort((a, b) => b.count - a.count);

  const bounties = solved.filter((c) => c.is_security_mission).length;

  return NextResponse.json(
    {
      signedIn: true,
      username: session.username,
      kinds: { challenges: solved.length - bounties, bounties },
      byLevel,
      byEcosystem,
      courses,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
