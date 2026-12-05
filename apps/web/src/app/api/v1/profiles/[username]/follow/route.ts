import { NextResponse } from "next/server";
import { ConsinzoError } from "@consinzo/shared";
import { setProfileFollow } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import { enforceSocialWriteLimit, resolveSocialViewer } from "@/lib/social-viewer";

type Context = { params: Promise<{ username: string }> };

async function setFollow(req: Request, context: Context, follow: boolean) {
  try {
    const viewer = await resolveSocialViewer();
    if (!viewer.session) {
      throw new ConsinzoError("UNAUTHORIZED", "Sign in to follow developers.", 401);
    }
    const { username } = await context.params;
    return NextResponse.json(
      await setProfileFollow(
        viewer.session.id,
        username,
        follow,
        enforceSocialWriteLimit(req, viewer)
      )
    );
  } catch (err) {
    return handleApiError(err);
  }
}

/** Follow. Idempotent: following someone you already follow is a no-op. */
export function PUT(req: Request, context: Context) {
  return setFollow(req, context, true);
}

/** Unfollow. Idempotent. */
export function DELETE(req: Request, context: Context) {
  return setFollow(req, context, false);
}
