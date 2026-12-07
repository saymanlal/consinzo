import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getLeaderboardStanding } from "@/lib/data-adapter";

const RANGES = ["daily", "weekly", "monthly", "yearly", "overall"] as const;

/**
 * The signed-in developer's place in every time range, in one answer, so switching range on
 * the leaderboard needs no further request.
 */
export async function GET() {
  const viewer = await getSessionUser().catch(() => null);
  if (!viewer) {
    return NextResponse.json({ me: null }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const standings = await Promise.all(
    RANGES.map((range) => getLeaderboardStanding(range, viewer.username))
  );
  return NextResponse.json(
    {
      me: {
        username: viewer.username,
        standings: Object.fromEntries(RANGES.map((range, i) => [range, standings[i]])),
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
