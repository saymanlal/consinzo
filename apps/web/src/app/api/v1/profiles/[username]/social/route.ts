import { NextResponse } from "next/server";
import { getProfileSocialState } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import { resolveSocialViewer } from "@/lib/social-viewer";

/** Counters for a profile plus the caller's own follow / reaction state. */
export async function GET(_req: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await context.params;
    const viewer = await resolveSocialViewer();
    const { targetUserId, ...graph } = await getProfileSocialState(
      username,
      viewer.session?.id,
      viewer.reactorKey
    );
    return NextResponse.json({
      ...graph,
      viewer: {
        isAuthenticated: Boolean(viewer.session),
        isSelf: viewer.session?.id === targetUserId,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
