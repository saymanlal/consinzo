import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getLeaderboardEntries,
  getLeaderboardStanding,
  type LeaderboardCategory,
} from "@/lib/data-adapter";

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
 * A signed-in caller also gets `me`: their own place and verified points for the category.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawCategory = (searchParams.get("category") ?? "overall") as LeaderboardCategory;
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "overall";
  const [leaderboard, viewer] = await Promise.all([
    getLeaderboardEntries(category),
    getSessionUser().catch(() => null),
  ]);
  const me = viewer
    ? { username: viewer.username, ...(await getLeaderboardStanding(category, viewer.username)) }
    : null;
  return NextResponse.json({ category, leaderboard, me });
}
