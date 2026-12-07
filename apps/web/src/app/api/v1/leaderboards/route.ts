import { NextResponse } from "next/server";
import { getLeaderboardEntries, type LeaderboardCategory } from "@/lib/data-adapter";

const VALID_CATEGORIES = new Set<LeaderboardCategory>([
  "overall",
  "security",
  "coding",
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

/**
 * Platform-wide standings. Contest standings are separate and live with each contest.
 * The answer is the same for every visitor, so it is cached at the edge: most requests never
 * reach this function. The caller's own place comes from /api/v1/leaderboards/me.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawCategory = (searchParams.get("category") ?? "overall") as LeaderboardCategory;
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "overall";
  const leaderboard = await getLeaderboardEntries(category);
  return NextResponse.json(
    { category, leaderboard },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } }
  );
}
