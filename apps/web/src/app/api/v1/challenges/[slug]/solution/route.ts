import { NextResponse } from "next/server";
import { ConsinzoError } from "@consinzo/shared";
import { requireSessionUser } from "@/lib/auth";
import { getPublicChallengeBySlug } from "@/lib/challenges";
import { loadPrivateReferenceSolution } from "@/lib/challenges/private-assets";
import {
  findActiveContestLockForSolution,
  getSolutionCredits,
  isSolutionUnlockedForUser,
  unlockSolutionWithCredit,
} from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { slug } = await context.params;
    const challenge = getPublicChallengeBySlug(slug);
    if (!challenge) {
      throw new ConsinzoError("NOT_FOUND", "Challenge not found.", 404);
    }

    const isAdmin = user.roles.some((r) => r === "super_admin" || r === "platform_admin");
    if (!isAdmin) {
      const lockingTitle = await findActiveContestLockForSolution(user.id, slug);
      if (lockingTitle) {
        return NextResponse.json(
          {
            error: {
              code: "CONTEST_SOLUTION_LOCKED",
              message: `Reference solutions are hidden while "${lockingTitle}" is running.`,
            },
          },
          { status: 403 }
        );
      }
    }
    const unlocked = isAdmin || (await isSolutionUnlockedForUser(user.id, slug));

    if (!unlocked) {
      const credits = await getSolutionCredits(user.id);
      return NextResponse.json(
        {
          error: {
            code: "SOLUTION_LOCKED",
            message:
              "This solution is locked. Pass this challenge to open it, or use a solution credit.",
          },
          credits,
        },
        { status: 403 }
      );
    }

    const solution = await loadPrivateReferenceSolution(slug);
    if (!solution) {
      throw new ConsinzoError("NOT_FOUND", "Reference solution unavailable.", 404);
    }
    return NextResponse.json(solution);
  } catch (err) {
    return handleApiError(err);
  }
}

/** Spend one solution credit (earned by passing any challenge) to open this solution. */
export async function POST(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { slug } = await context.params;
    if (!getPublicChallengeBySlug(slug)) {
      throw new ConsinzoError("NOT_FOUND", "Challenge not found.", 404);
    }
    const credits = await unlockSolutionWithCredit(user.id, slug);
    return NextResponse.json({ ok: true, credits });
  } catch (err) {
    return handleApiError(err);
  }
}
