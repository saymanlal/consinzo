import { NextResponse } from "next/server";
import { ConsinzoError } from "@consinzo/shared";
import { getSessionUser } from "@/lib/auth";
import { listProfileConnections } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

/**
 * One page of a profile's followers or following.
 * `?type=followers|following&cursor=<opaque>&limit=<1-50>`
 */
export async function GET(req: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await context.params;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    if (type !== "followers" && type !== "following") {
      throw new ConsinzoError("VALIDATION_ERROR", "type must be followers or following.", 400);
    }
    const limitRaw = Number(searchParams.get("limit"));
    const session = await getSessionUser();
    const page = await listProfileConnections(username, type, {
      cursor: searchParams.get("cursor"),
      limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined,
      viewerUserId: session?.id,
    });
    return NextResponse.json(page);
  } catch (err) {
    return handleApiError(err);
  }
}
