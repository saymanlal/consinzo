import { NextResponse } from "next/server";
import { getSessionProfile, maskPhone, SYNTHETIC_EMAIL_DOMAIN } from "@/lib/auth";
import { getProfileSocialGraph, getUserDashboardState } from "@/lib/data-adapter";

export async function GET() {
  // One profile load serves both the session and the response body.
  const profile = await getSessionProfile();
  if (!profile) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const session = {
    id: profile.id,
    email: profile.email,
    username: profile.username,
    displayName: profile.displayName,
    roles: profile.roles,
  };
  const [state, social] = await Promise.all([
    getUserDashboardState(session.id),
    getProfileSocialGraph(session.id),
  ]);

  return NextResponse.json({
    user: {
      ...session,
      bio: profile?.bio ?? "",
      city: profile?.city ?? "",
      country: profile?.country ?? "",
      githubUrl: profile?.githubUrl ?? "",
      websiteUrl: profile?.websiteUrl ?? "",
      xUrl: profile?.xUrl ?? "",
      linkedinUrl: profile?.linkedinUrl ?? "",
      avatarUrl: profile?.avatarUrl ?? "",
      handleExtension: profile?.handleExtension ?? "",
      totalPoints: profile?.totalPoints ?? 0,
      challengesCompleted: profile?.challengesCompleted ?? 0,
      securityMissionsCompleted: profile?.securityMissionsCompleted ?? 0,
      // A wallet account has a placeholder address, not a real mailbox: never show it.
      email: session.email.endsWith(SYNTHETIC_EMAIL_DOMAIN) ? "" : session.email,
      walletAddress: profile?.walletAddress ?? null,
      phone: profile?.phone ? maskPhone(profile.phone) : null,
      authProvider: profile?.authProvider ?? "password",
      isPrivate: profile?.isPrivate ?? false,
    },
    unlocks: state.unlocks,
    achievements: state.achievements,
    bookmarks: state.bookmarks,
    streak: state.streak,
    activity: state.activity,
    social,
  });
}
