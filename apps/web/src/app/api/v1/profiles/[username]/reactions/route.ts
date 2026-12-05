import { NextResponse } from "next/server";
import { z } from "zod";
import { PROFILE_REACTION_KINDS, setProfileReaction } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import {
  enforceSocialWriteLimit,
  persistVisitor,
  resolveSocialViewer,
} from "@/lib/social-viewer";

type Context = { params: Promise<{ username: string }> };

const ReactionSchema = z.object({
  reaction: z.enum(PROFILE_REACTION_KINDS as [string, ...string[]]),
});

async function setReaction(req: Request, context: Context, active: boolean) {
  try {
    const { username } = await context.params;
    const { reaction } = ReactionSchema.parse(await req.json());
    const viewer = await resolveSocialViewer(true);
    await enforceSocialWriteLimit(req, viewer);
    const graph = await setProfileReaction(
      username,
      viewer.reactorKey!,
      reaction as (typeof PROFILE_REACTION_KINDS)[number],
      active,
      viewer.session?.id
    );
    return persistVisitor(NextResponse.json(graph), viewer);
  } catch (err) {
    return handleApiError(err);
  }
}

/** Add a reaction. Open to signed-out visitors; idempotent per visitor and kind. */
export function PUT(req: Request, context: Context) {
  return setReaction(req, context, true);
}

/** Remove a reaction. Idempotent. */
export function DELETE(req: Request, context: Context) {
  return setReaction(req, context, false);
}
