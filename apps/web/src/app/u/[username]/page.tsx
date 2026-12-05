import { ActivityHeatmap } from "@/components/activity-heatmap";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Flame,
  Github,
  Globe,
  Linkedin,
  Lock,
  MapPin,
  Trophy,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { DarkBand } from "@/components/marketing/blocks";
import { PortfolioOwnerActions } from "@/components/portfolio-owner-bar";
import { ProfileSocialActions } from "@/components/profile-social-actions";
import { getAchievementMeta } from "@/lib/achievements";
import { getAvatarPreset } from "@/lib/avatars";
import { getProfileSocialGraph, getPublicDeveloperPortfolio } from "@/lib/data-adapter";
import { getHandleExtensionMeta } from "@/lib/handle-extensions";
import { safeWebUrl } from "@/lib/safe-url";
import { SITE } from "@/lib/site";
import { resolveSocialViewer } from "@/lib/social-viewer";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ badge?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { username } = await params;
  const { badge } = await searchParams;
  const portfolio = await getPublicDeveloperPortfolio(username);
  if (!portfolio) return { title: "Developer not found", robots: { index: false } };
  if (portfolio.restricted) {
    return {
      title: `${portfolio.displayName} (@${portfolio.username}${portfolio.handleExtension || ""})`,
      description: `This ${SITE.name} profile is private.`,
      robots: { index: false, follow: false },
    };
  }

  const sharedBadge =
    badge && portfolio.achievements.some((a) => a.achievementId === badge)
      ? getAchievementMeta(badge)
      : null;
  const title = sharedBadge
    ? `${portfolio.displayName} earned “${sharedBadge.title}”`
    : `${portfolio.displayName} (@${portfolio.username}${portfolio.handleExtension || ""})`;
  const locationLabel = [portfolio.city, portfolio.country].filter(Boolean).join(", ");
  const description = sharedBadge
    ? `${sharedBadge.description} Verified on ${SITE.name}.`
    : `${portfolio.displayName}${locationLabel ? ` (${locationLabel})` : ""} on ${SITE.name}: ${portfolio.challengesCompleted} challenges passed, ${portfolio.securityMissionsCompleted} security missions cleared, ${portfolio.totalPoints} verified points, ${portfolio.achievements.length} badges.`;
  const path = `/u/${portfolio.username}`;
  const cardImage = sharedBadge
    ? `/api/v1/badges/image?username=${encodeURIComponent(portfolio.username)}&badge=${encodeURIComponent(sharedBadge.id)}`
    : `/u/${portfolio.username}/opengraph-image`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "profile",
      title,
      description,
      url: sharedBadge ? `${path}?badge=${sharedBadge.id}` : path,
      siteName: SITE.name,
      images: [{ url: cardImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [cardImage],
    },
  };
}

export default async function PublicDeveloperProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  const { badge } = await searchParams;
  const viewer = await resolveSocialViewer();
  const portfolio = await getPublicDeveloperPortfolio(username, viewer.session?.id);
  if (!portfolio) notFound();

  if (portfolio.restricted) {
    const restrictedExt = getHandleExtensionMeta(portfolio.handleExtension);
    return (
      <DarkBand aurora={false}>
        <div className="mx-auto flex min-h-screen max-w-4xl flex-col items-center border-x border-white/10 bg-[#09090B] px-5 pt-24 text-center">
          <Avatar
            username={portfolio.username}
            displayName={portfolio.displayName}
            avatarUrl={portfolio.avatarUrl}
            className="h-24 w-24 text-2xl"
          />
          <h1 className="mt-5 text-xl font-bold tracking-tight text-white sm:text-2xl">
            {portfolio.displayName}
          </h1>
          <p className="font-mono text-sm text-zinc-400">
            @{portfolio.username}
            {restrictedExt ? (
              <span className="font-semibold text-cyan-300">{restrictedExt.ext}</span>
            ) : null}
          </p>
          <div className="mt-8 flex max-w-sm flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-7">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5">
              <Lock className="h-5 w-5 text-zinc-300" />
            </span>
            <h2 className="text-sm font-semibold text-white">This profile is private</h2>
            <p className="text-xs leading-relaxed text-zinc-400">
              Only {portfolio.displayName} can see their verified builds, badges, followers and
              reactions.
            </p>
          </div>
        </div>
      </DarkBand>
    );
  }

  // Counters already came with the portfolio; only the viewer's own state is looked up here.
  const social = await getProfileSocialGraph(
    portfolio.id,
    viewer.session?.id,
    viewer.session?.id === portfolio.id ? undefined : viewer.reactorKey,
    {
      followers_count: portfolio.followersCount,
      following_count: portfolio.followingCount,
      reaction_counts: portfolio.reactionCounts,
    }
  );

  const links = {
    github: safeWebUrl(portfolio.githubUrl),
    linkedin: safeWebUrl(portfolio.linkedinUrl),
    x: safeWebUrl(portfolio.xUrl),
    website: safeWebUrl(portfolio.websiteUrl),
  };
  const locationLabel = [portfolio.city, portfolio.country].filter(Boolean).join(", ");
  const extMeta = getHandleExtensionMeta(portfolio.handleExtension);
  const preset = getAvatarPreset(portfolio.avatarUrl);
  const bannerA = preset ? preset.accent : "#22d3ee";
  const bannerB = preset ? preset.secondary : "#8b5cf6";

  return (
    <DarkBand aurora={false}>
      <div className="mx-auto min-h-screen max-w-4xl border-x border-white/10 bg-[#09090B]">
        {/* X-style top sticky identity bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-white sm:text-lg">
              {portfolio.displayName}
            </h1>
            <p className="font-mono text-[11px] text-zinc-400">
              {portfolio.challengesCompleted} verified builds ·{" "}
              {portfolio.totalPoints.toLocaleString("en-US")} pts
            </p>
          </div>
          <PortfolioOwnerActions username={portfolio.username} />
        </div>

        {/* Atmospheric cyber-grid profile banner */}
        <div
          className="relative h-36 border-b border-white/10 sm:h-44"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 25%, ${bannerA}38, transparent 52%), radial-gradient(circle at 82% 75%, ${bannerB}38, transparent 52%), linear-gradient(135deg, #111118 0%, #09090c 100%)`,
          }}
        >
          <div
            aria-hidden
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />
        </div>

        {/* Overlapping Avatar & Top Social Action Bar */}
        <div className="px-4 pb-6 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="relative z-10 -mt-12 w-fit rounded-2xl bg-[#09090B] p-1 ring-4 ring-[#09090B] sm:-mt-14">
              <Avatar
                username={portfolio.username}
                displayName={portfolio.displayName}
                avatarUrl={portfolio.avatarUrl}
                className="h-24 w-24 sm:h-28 sm:w-28 text-2xl"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:pt-3">
              {links.github && (
                <a
                  href={links.github}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
                >
                  <Github className="h-3.5 w-3.5" /> GitHub
                </a>
              )}
              {links.linkedin && (
                <a
                  href={links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
                >
                  <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                </a>
              )}
              {links.x && (
                <a
                  href={links.x}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> X
                </a>
              )}
              {links.website && (
                <a
                  href={links.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
                >
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              )}
            </div>
          </div>

          {/* Clean Display Name & Handle with extension ONLY on username */}
          <div className="mt-3">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {portfolio.displayName}
            </h2>
            <p className="font-mono text-sm text-zinc-400">
              @{portfolio.username}
              {extMeta ? <span className="text-cyan-300 font-semibold">{extMeta.ext}</span> : null}
            </p>
            {portfolio.isPrivate && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[11px] font-medium text-amber-100">
                <Lock className="h-3 w-3" />
                Private profile: only you can see this page
              </p>
            )}
          </div>

          {portfolio.bio && (
            <p className="mt-3 max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-zinc-200">
              {portfolio.bio}
            </p>
          )}

          {/* X-style inline metadata row */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-400">
            {locationLabel && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                {locationLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-zinc-500" />
              Joined{" "}
              <time dateTime={portfolio.joinedAt}>
                {new Date(portfolio.joinedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  timeZone: "UTC",
                })}
              </time>
            </span>
          </div>

          {/* X-style inline metrics strip */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span>
              <strong className="font-mono text-sm text-white">
                {portfolio.totalPoints.toLocaleString("en-US")}
              </strong>{" "}
              <span className="text-zinc-400">Verified Points</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">
                {portfolio.challengesCompleted}
              </strong>{" "}
              <span className="text-zinc-400">Challenges</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">
                {portfolio.securityMissionsCompleted}
              </strong>{" "}
              <span className="text-zinc-400">Audits</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">
                {portfolio.achievements.length}
              </strong>{" "}
              <span className="text-zinc-400">Badges</span>
            </span>
            {portfolio.streak.currentDays > 0 && (
              <span className="inline-flex items-center gap-1 text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                <strong className="font-mono text-sm">{portfolio.streak.currentDays}d</strong>{" "}
                <span className="text-zinc-400">Streak</span>
              </span>
            )}
          </div>

          {/* Interactive Follow/Followers + Public Emoji Reactions + Separate Share Profile & Profile Card Buttons */}
          <ProfileSocialActions
            username={portfolio.username}
            subject={{
              displayName: portfolio.displayName,
              username: portfolio.username,
              totalPoints: portfolio.totalPoints,
              challengesCompleted: portfolio.challengesCompleted,
              securityMissionsCompleted: portfolio.securityMissionsCompleted,
              badgeCount: portfolio.achievements.length,
              streakDays: portfolio.streak.currentDays,
            }}
            initialState={{
              ...social,
              viewer: {
                isAuthenticated: Boolean(viewer.session),
                isSelf: viewer.session?.id === portfolio.id,
              },
            }}
          />
        </div>

        {/* Hairline Section: Achievement Vault */}
        <div className="border-t border-white/10 px-5 py-7">
          <BadgeShowcase
            profile={{
              username: portfolio.username,
              displayName: portfolio.displayName,
              totalPoints: portfolio.totalPoints,
              challengesCompleted: portfolio.challengesCompleted,
              securityMissionsCompleted: portfolio.securityMissionsCompleted,
              streakDays: portfolio.streak.currentDays,
            }}
            earned={portfolio.achievements}
            highlightId={badge}
            canShare={viewer.session?.id === portfolio.id}
          />
        </div>

        <ActivityHeatmap
          activity={portfolio.activity}
          streak={portfolio.streak}
          owner={viewer.session?.id === portfolio.id}
          className="border-t border-white/10"
        />

        {/* Sharp Architectural Columns for Verified Completions & Competitions */}
        <div className="grid border-t border-white/10 lg:grid-cols-[1.45fr_0.85fr] lg:divide-x lg:divide-white/10">
          <section className="p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Verified completions ({portfolio.completedChallenges.length})
            </h2>
            {portfolio.completedChallenges.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-500">No verified completions yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-white/10 border-t border-white/10">
                {portfolio.completedChallenges.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/challenges/${c.slug}`}
                    className="cz-focus flex items-center justify-between gap-3 py-3.5 text-sm transition hover:bg-white/[0.03]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-white">{c.title}</span>
                      <span className="font-mono text-[11px] text-zinc-500">{c.category}</span>
                    </span>
                    <DifficultyBadge difficulty={c.difficulty} surface="dark" className="shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="border-t border-white/10 p-5 sm:p-6 lg:border-t-0">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Trophy className="h-4 w-4 text-violet-300" />
              Competitions ({portfolio.contests.length})
            </h2>
            {portfolio.contests.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-500">No competition entries yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-white/10 border-t border-white/10 text-sm">
                {portfolio.contests.map((ct) => (
                  <div key={ct.slug} className="py-3 font-medium text-zinc-200">
                    {ct.title}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DarkBand>
  );
}
