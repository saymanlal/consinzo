import { NextResponse } from "next/server";
import { listPublishedChallenges } from "@/lib/challenges";
import { handleApiError } from "@/lib/http";
import { requireOrganizer } from "@/lib/organizer/session";

/**
 * The challenge catalogue for the event editor. It only changes on deploy, so the browser
 * may keep it for a few minutes instead of downloading it with every dashboard load.
 */
export async function GET() {
  try {
    await requireOrganizer();
    const challenges = listPublishedChallenges().map((c) => ({
      slug: c.slug,
      title: c.title,
      ecosystem: c.ecosystem,
      difficulty: c.difficulty,
      maxPoints: c.scoring.max_points,
    }));
    return NextResponse.json(
      { challenges },
      { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
