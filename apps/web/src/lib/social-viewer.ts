import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./auth";
import { enforceRateLimitGlobal, getClientIp } from "./rate-limit";

export const VISITOR_COOKIE = "consinzo_visitor";

const VISITOR_ID = /^[0-9a-zA-Z-]{8,64}$/;

export interface SocialViewer {
  session: SessionUser | null;
  /** Stable identity for reactions: the account when signed in, else the visitor cookie. */
  reactorKey: string | undefined;
  /** Set when a visitor id was minted for this request and still has to be sent back. */
  newVisitorId: string | undefined;
}

/**
 * Resolves who is looking at a profile. Signed-out visitors can react, so they are given an
 * anonymous id (only when `mintVisitor` is set, i.e. on a write) that keeps their reactions
 * stable across visits.
 */
export async function resolveSocialViewer(mintVisitor = false): Promise<SocialViewer> {
  const session = await getSessionUser();
  if (session) return { session, reactorKey: `user:${session.id}`, newVisitorId: undefined };

  const existing = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (existing && VISITOR_ID.test(existing)) {
    return { session: null, reactorKey: `anon:${existing}`, newVisitorId: undefined };
  }
  if (!mintVisitor) return { session: null, reactorKey: undefined, newVisitorId: undefined };

  const visitorId = crypto.randomUUID();
  return { session: null, reactorKey: `anon:${visitorId}`, newVisitorId: visitorId };
}

export function persistVisitor<T extends NextResponse>(res: T, viewer: SocialViewer): T {
  if (viewer.newVisitorId) {
    res.cookies.set(VISITOR_COOKIE, viewer.newVisitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
  }
  return res;
}

/** Caps follow / reaction writes per account, or per address for signed-out visitors. */
export async function enforceSocialWriteLimit(req: Request, viewer: SocialViewer) {
  const who = viewer.session ? `user:${viewer.session.id}` : `ip:${getClientIp(req)}`;
  await enforceRateLimitGlobal(`social-write:${who}`, 60, 60_000, "follow and reaction changes");
}
