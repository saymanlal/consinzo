import { NextResponse } from "next/server";
import { ConsinzoError } from "@consinzo/shared";
import { getProfileSocialGraph, getPublicDeveloperPortfolio } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import { resolveSocialViewer } from "@/lib/social-viewer";

/** Counters for a profile plus the caller's own follow / reaction state. */
export async function GET(_req: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await context.params;
    const viewer = await resolveSocialViewer();
    const portfolio = await getPublicDeveloperPortfolio(username, viewer.session?.id);
    if (!portfolio) throw new ConsinzoError("NOT_FOUND", "Profile not found.", 404);
    if (portfolio.restricted) {
      throw new ConsinzoError("PROFILE_PRIVATE", "This profile is private.", 403);
    }
    const graph = await getProfileSocialGraph(portfolio.id, viewer.session?.id, viewer.reactorKey);
    return NextResponse.json({
      ...graph,
      viewer: {
        isAuthenticated: Boolean(viewer.session),
        isSelf: viewer.session?.id === portfolio.id,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
