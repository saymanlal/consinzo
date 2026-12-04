import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getProfileSocialGraph,
  getPublicDeveloperPortfolio,
  toggleProfileFollow,
} from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import { ConsinzoError } from "@consinzo/shared";

const VISITOR_COOKIE = "consinzo_visitor";

export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const portfolio = await getPublicDeveloperPortfolio(username);
  if (!portfolio) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Profile not found." } }, { status: 404 });
  }
  const session = await getSessionUser();
  const visitorId = (await cookies()).get(VISITOR_COOKIE)?.value;
  const reactorKey = session ? `user:${session.id}` : visitorId ? `anon:${visitorId}` : undefined;
  const graph = await getProfileSocialGraph(portfolio.id, session?.id, reactorKey);
  return NextResponse.json(graph);
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      throw new ConsinzoError("UNAUTHORIZED", "Sign in to follow developers.", 401);
    }
    const { username } = await context.params;
    const graph = await toggleProfileFollow(session.id, username);
    return NextResponse.json(graph);
  } catch (err) {
    return handleApiError(err);
  }
}
