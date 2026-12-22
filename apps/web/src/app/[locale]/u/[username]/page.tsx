import { ActivityHeatmap } from "@/components/activity-heatmap";
import type { Metadata } from "next";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  ExternalLink,
  Flame,
  Github,
  Globe,
  Linkedin,
  Lock,
  MapPin,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { DarkBand } from "@/components/marketing/blocks";
import { PortfolioOwnerActions } from "@/components/portfolio-owner-bar";
import { ProfileSocialActions } from "@/components/profile-social-actions";
import { getAchievementMeta } from "@/lib/achievements";
import { getUserCourseSummaries } from "@/lib/academy-progress";
import { findUserByUsername, getProfileSocialGraph, getPublicDeveloperPortfolio } from "@/lib/data-adapter";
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
  const basicUser = await findUserByUsername(username);
  if (basicUser) {
    await getUserCourseSummaries(basicUser.id).catch(() => undefined);
  }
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

  const isOwner = viewer.session?.id === portfolio.id;
  const profileLinks = [
    { href: links.github, label: "GitHub", icon: Github },
    { href: links.linkedin, label: "LinkedIn", icon: Linkedin },
    { href: links.x, label: "X", icon: ExternalLink },
    { href: links.website, label: "Website", icon: Globe },
  ].filter((l) => l.href);
  const figures = [
    { label: "Verified points", value: portfolio.totalPoints.toLocaleString("en-US") },
    { label: "Challenges passed", value: String(portfolio.challengesCompleted) },
    { label: "Security missions", value: String(portfolio.securityMissionsCompleted) },
    { label: "Badges", value: String(portfolio.achievements.length) },
  ];

  return (
    <DarkBand aurora={false}>
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">
          <Avatar
            username={portfolio.username}
            displayName={portfolio.displayName}
            avatarUrl={portfolio.avatarUrl}
            className="h-20 w-20 shrink-0 text-2xl sm:h-28 sm:w-28"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="break-words text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
                  {portfolio.displayName}
                </h1>
                <p className="mt-0.5 font-mono text-sm text-zinc-400">
                  @{portfolio.username}
                  {extMeta ? <span className="text-zinc-200">{extMeta.ext}</span> : null}
                </p>
              </div>
              <PortfolioOwnerActions username={portfolio.username} />
            </div>

            {portfolio.isPrivate && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-amber-300/25 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                <Lock className="h-3 w-3" />
                Private profile: only you can see this page
              </p>
            )}

            {portfolio.bio && (
              <p className="mt-3 max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-zinc-300">
                {portfolio.bio}
              </p>
            )}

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
              {portfolio.streak.currentDays > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-zinc-500" />
                  {portfolio.streak.currentDays}-day streak
                </span>
              )}
              {profileLinks.map((l) => (
                <a
                  key={l.label}
                  href={l.href!}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="cz-pf-link cz-focus"
                >
                  <l.icon className="h-3.5 w-3.5" />
                  {l.label}
                </a>
              ))}
            </div>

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
                  isSelf: isOwner,
                },
              }}
            />
          </div>
        </header>

        <section aria-label="Verified record" className="cz-pf-section cz-pf-rule mt-8">
          <dl className="cz-pf-stats">
            {figures.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <ActivityHeatmap
          activity={portfolio.activity}
          streak={portfolio.streak}
          owner={isOwner}
          inset={false}
        />

        <div className="cz-pf-section">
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
            canShare={isOwner}
          />
        </div>

        <div className="cz-pf-section grid gap-x-12 gap-y-8 lg:grid-cols-[1.5fr_1fr]">
          <section>
            <h2 className="cz-pf-h2">
              Verified completions
              <span className="cz-pf-h2-note">{portfolio.completedChallenges.length}</span>
            </h2>
            {portfolio.completedChallenges.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">No verified completions yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-white/[0.08]">
                {portfolio.completedChallenges.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/challenges/${c.slug}`}
                    className="cz-focus group flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-zinc-100 group-hover:text-white group-hover:underline group-hover:underline-offset-4">
                        {c.title}
                      </span>
                      <span className="text-xs text-zinc-500">{c.category}</span>
                    </span>
                    <DifficultyBadge difficulty={c.difficulty} surface="dark" className="shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="cz-pf-h2">
              Competitions
              <span className="cz-pf-h2-note">{portfolio.contests.length}</span>
            </h2>
            {portfolio.contests.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">No competition entries yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-white/[0.08] text-sm">
                {portfolio.contests.map((ct) => (
                  <div key={ct.slug} className="py-3 text-zinc-200">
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
