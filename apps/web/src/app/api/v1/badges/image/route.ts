import { ImageResponse } from "next/og";
import { renderBadgeOgCard } from "@/components/badge-og-card";
import { getAchievementMeta } from "@/lib/achievements";
import { getPublicDeveloperPortfolio } from "@/lib/data-adapter";
import { formatDeveloperHandle } from "@/lib/handle-extensions";

export const dynamic = "force-dynamic";

const SAFE_USERNAME = /^[a-z0-9_-]{3,32}$/;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawUser = (searchParams.get("username") ?? "").trim().toLowerCase();
  const badgeId = (searchParams.get("badge") ?? "").trim();
  const format = searchParams.get("format") === "square" ? "square" : "landscape";
  const download = searchParams.get("download") === "1";

  const width = format === "square" ? 1080 : 1200;
  const height = format === "square" ? 1080 : 630;

  const portfolio = SAFE_USERNAME.test(rawUser)
    ? await getPublicDeveloperPortfolio(rawUser)
    : null;
  const meta = badgeId ? getAchievementMeta(badgeId) : null;

  const displayName = portfolio?.displayName ?? (rawUser ? `@${rawUser}` : "Verified Builder");
  const handle = portfolio
    ? formatDeveloperHandle(portfolio.username, portfolio.handleExtension)
    : rawUser
      ? `@${rawUser}`
      : "@consinzo";
  const earnedEntry =
    badgeId && portfolio
      ? portfolio.achievements.find((a) => a.achievementId === badgeId)
      : undefined;

  const stats = portfolio
    ? [
        { label: "VERIFIED PTS", value: portfolio.totalPoints.toLocaleString("en-US") },
        { label: "PASSED", value: String(portfolio.challengesCompleted) },
        { label: "AUDITS", value: String(portfolio.securityMissionsCompleted) },
        { label: "BADGES", value: String(portfolio.achievements.length) },
      ]
    : [
        { label: "PLATFORM", value: "CONSINZO" },
        { label: "EXECUTION", value: "EVM + NEAR" },
        { label: "GRADING", value: "HIDDEN SUITES" },
      ];

  const reactionsTotal = portfolio
    ? Object.values(portfolio.reactionCounts ?? {}).reduce((a, b) => a + b, 0)
    : 0;
  const location = portfolio
    ? [portfolio.city, portfolio.country].filter(Boolean).join(", ")
    : "";
  const topBadges = portfolio
    ? portfolio.achievements
        .map((a) => getAchievementMeta(a.achievementId))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .slice(0, 3)
        .map((m) => ({ title: m.title, rarity: m.rarity, color: m.colors[0] }))
    : [];

  const filename = `consinzo-${badgeId || "profile-card"}-${portfolio?.username || "card"}.png`;

  const response = new ImageResponse(
    renderBadgeOgCard({
      meta,
      displayName,
      handle,
      awardedAt: earnedEntry?.awardedAt,
      isSquare: format === "square",
      stats,
      profile: portfolio
        ? {
            bio: portfolio.bio,
            location,
            avatarUrl: portfolio.avatarUrl,
            followersCount: portfolio.followersCount,
            followingCount: portfolio.followingCount,
            reactionsTotal,
            streakDays: portfolio.streak.currentDays,
            topBadges,
          }
        : undefined,
    }),
    { width, height }
  );

  response.headers.set("Cache-Control", "no-store, max-age=0, must-revalidate");
  if (download) {
    response.headers.set("Content-Disposition", `attachment; filename="${filename}"`);
  }
  return response;
}
