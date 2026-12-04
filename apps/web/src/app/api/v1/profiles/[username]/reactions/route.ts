import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  getProfileSocialGraph,
  getPublicDeveloperPortfolio,
  toggleProfileReaction,
} from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const VISITOR_COOKIE = "consinzo_visitor";

const ReactionSchema = z.object({
  reaction: z.enum(["heart", "fire", "rocket", "shield", "bolt"]),
});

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
  req: Request,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await context.params;
    const body = ReactionSchema.parse(await req.json());
    const session = await getSessionUser();
    const cookieStore = await cookies();
    let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
    let shouldSetCookie = false;

    if (!session && !visitorId) {
      visitorId = crypto.randomUUID();
      shouldSetCookie = true;
    }

    const reactorKey = session ? `user:${session.id}` : `anon:${visitorId}`;
    const graph = await toggleProfileReaction(username, reactorKey, body.reaction, session?.id);
    const res = NextResponse.json(graph);

    if (shouldSetCookie && visitorId) {
      res.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 365 * 24 * 60 * 60,
      });
    }
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
