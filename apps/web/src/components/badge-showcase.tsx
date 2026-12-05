"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, Flame, Share2, Sparkles, X } from "lucide-react";
import {
  AchievementMedal,
  BadgePreviewStage,
  RARITY_PILL_STYLE,
} from "@/components/achievement-badge";
import { ShareDialog } from "@/components/share-dialog";
import {
  ACHIEVEMENT_ORDER,
  getAchievementMeta,
  RARITY_ORDER,
  type AchievementRarity,
} from "@/lib/achievements";
import type { ShareSubject } from "@/lib/share";

export interface ShowcaseProfile {
  username: string;
  displayName: string;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  streakDays?: number;
}

type FilterTab = "all" | "earned" | "Legend" | "Streak" | "rare_epic";

/**
 * Architectural Web3 Achievement Vault: showcases sculpted collectibles with rarity tiers,
 * dynamic component-level Preview (no card wrapper or 3D copy), and direct PNG share drafting.
 */
export function BadgeShowcase({
  profile,
  earned,
  highlightId,
  canShare = true,
}: {
  profile: ShowcaseProfile;
  earned: Array<{ achievementId: string; awardedAt: string }>;
  highlightId?: string;
  /** Share actions are for the profile's owner; visitors can only look. */
  canShare?: boolean;
}) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [sharing, setSharing] = useState<{ badgeId?: string } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const earnedMap = new Map(earned.map((a) => [a.achievementId, a.awardedAt]));

  const sortedIds = [...new Set([...ACHIEVEMENT_ORDER, ...earnedMap.keys()])].sort((a, b) => {
    const earnedDiff = Number(earnedMap.has(b)) - Number(earnedMap.has(a));
    if (earnedDiff !== 0) return earnedDiff;
    return (
      RARITY_ORDER[getAchievementMeta(b).rarity] - RARITY_ORDER[getAchievementMeta(a).rarity]
    );
  });

  const visibleIds = sortedIds.filter((id) => {
    const meta = getAchievementMeta(id);
    if (filter === "earned") return earnedMap.has(id);
    if (filter === "Legend") return meta.rarity === "Legend";
    if (filter === "Streak") return meta.rarity === "Streak";
    if (filter === "rare_epic") return meta.rarity === "Rare" || meta.rarity === "Epic";
    return true;
  });

  const subject = (badgeId?: string): ShareSubject => {
    const meta = badgeId ? getAchievementMeta(badgeId) : null;
    return {
      ...profile,
      badgeCount: earnedMap.size,
      badge: meta
        ? { title: meta.title, feat: meta.feat, track: meta.track, rarity: meta.rarity }
        : undefined,
    };
  };

  const countByRarity = (r: AchievementRarity) =>
    sortedIds.filter((id) => getAchievementMeta(id).rarity === r && earnedMap.has(id)).length;

  const filters: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: `All (${sortedIds.length})` },
    { id: "earned", label: `Earned (${earnedMap.size})` },
    { id: "Legend", label: `Legend (${countByRarity("Legend")})` },
    { id: "Streak", label: `Streak (${countByRarity("Streak")})` },
    { id: "rare_epic", label: "Rare & Epic" },
  ];

  const previewMeta = previewId ? getAchievementMeta(previewId) : null;
  const previewAwardedAt = previewId ? earnedMap.get(previewId) : undefined;

  return (
    <section aria-labelledby="badges-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="badges-heading" className="text-base font-semibold text-white sm:text-lg">
              Achievement Vault
            </h2>
            {typeof profile.streakDays === "number" && profile.streakDays > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-orange-200">
                <Flame className="h-3 w-3 text-orange-400" />
                {profile.streakDays}d active streak
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            {earnedMap.size} of {sortedIds.length} unlocked across Core, Rare, Epic, Streak, and
            Legend tiers. Select any crest to preview{canShare ? " or share" : ""}.
          </p>
        </div>

{canShare && (
        <button
          type="button"
          onClick={() => setSharing({})}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share profile card
        </button>
        )}
      </div>

      {/* X-style hairline underline filter strip */}
      <div className="mt-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-white/10 pb-0.5 sm:flex-wrap" role="group" aria-label="Badge tier filters">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2.5 text-xs font-medium transition ${
              filter === f.id
                ? "text-white after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:rounded-full after:bg-cyan-400"
                : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visibleIds.length === 0 ? (
        <div className="border-b border-white/10 py-10 text-center text-xs text-zinc-400">
          No badges match this filter yet. Pass verified engineering &amp; security challenges to
          unlock higher tiers.
        </div>
      ) : (
        <ul className="grid grid-cols-1 border-l border-white/10 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {visibleIds.map((id) => {
            const meta = getAchievementMeta(id);
            const awardedAt = earnedMap.get(id);
            const isEarned = Boolean(awardedAt);
            const highlighted = highlightId === id && isEarned;
            return (
              <li
                key={id}
                style={
                  isEarned
                    ? ({
                        backgroundImage: `radial-gradient(circle at 50% 25%, ${meta.colors[0]}1c, transparent 62%)`,
                      } as React.CSSProperties)
                    : undefined
                }
                className={`group relative flex flex-col items-center border-b border-r border-white/10 p-4 text-center transition hover:bg-white/[0.03] sm:p-5 ${
                  highlighted ? "ring-1 ring-inset ring-cyan-400/70" : ""
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1 text-[9px] font-mono uppercase tracking-wider">
                  <span
                    className={`rounded-full border px-2 py-0.5 font-semibold ${
                      isEarned
                        ? RARITY_PILL_STYLE[meta.rarity]
                        : "border-white/10 bg-white/[0.02] text-zinc-500"
                    }`}
                  >
                    {meta.rarity}
                  </span>
                  <span className="text-zinc-500">{meta.code}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewId(id)}
                  className="mt-4 cursor-pointer rounded-full p-1 transition focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                  aria-label={`Preview ${meta.title}`}
                >
                  <AchievementMedal id={id} earned={isEarned} isNew={highlighted} />
                </button>

                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  {meta.track}
                </p>
                <h3
                  className={`mt-1 text-sm font-semibold ${
                    isEarned ? "text-white" : "text-zinc-400"
                  }`}
                >
                  {meta.title}
                </h3>
                <p className="mt-1 flex-1 text-[11px] leading-relaxed text-zinc-400">
                  {meta.description}
                </p>

                {isEarned ? (
                  <>
                    <p className="mt-2.5 text-[11px] text-emerald-300">
                      Earned{" "}
                      <time dateTime={awardedAt}>
                        {new Date(awardedAt!).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </time>
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewId(id)}
                        className="cz-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-white/35 hover:text-white"
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </button>
{canShare && (
                      <button
                        type="button"
                        onClick={() => setSharing({ badgeId: id })}
                        className="cz-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
                      >
                        <Share2 className="h-3 w-3" />
                        Share
                      </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="mt-3 flex flex-col items-center gap-1.5">
                    <span className="font-mono text-[10px] text-zinc-500">{meta.criteria}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewId(id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      Preview
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Minimal Floating Crest Component Preview Modal (portaled to body cleanly) */}
      {mounted && previewId && previewMeta
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
              onMouseDown={(e) => e.target === e.currentTarget && setPreviewId(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Badge Preview"
                className="relative flex w-full max-w-md flex-col items-center px-6 py-8 text-center"
              >
                <button
                  type="button"
                  onClick={() => setPreviewId(null)}
                  aria-label="Close preview"
                  className="cz-focus absolute right-2 top-2 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/5 text-zinc-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

                <BadgePreviewStage id={previewId} earned={Boolean(previewAwardedAt)} />

                <div className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em]">
                  <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${RARITY_PILL_STYLE[previewMeta.rarity]}`}>
                    {previewMeta.rarity}
                  </span>
                  <span className="text-zinc-400">{previewMeta.code}</span>
                </div>

                <h3 className="mt-2.5 text-xl font-bold tracking-tight text-white">
                  {previewMeta.title}
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-300">
                  {previewMeta.description}
                </p>
                <p className="mt-2 font-mono text-[11px] text-zinc-400">
                  {previewAwardedAt
                    ? `@${profile.username} · Verified ${new Date(previewAwardedAt).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }
                      )}`
                    : `Requirement: ${previewMeta.criteria}`}
                </p>

                {previewAwardedAt && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = previewId;
                      setPreviewId(null);
                      setSharing({ badgeId: id });
                    }}
                    className="cz-btn cz-btn-primary mt-5 text-xs"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Draft Social Post + Attach Badge Image
                  </button>
                )}
              </div>
            </div>,
            document.body
          )
        : null}

      {sharing && (
        <ShareDialog
          subject={subject(sharing.badgeId)}
          badgeId={sharing.badgeId}
          onClose={() => setSharing(null)}
        />
      )}
    </section>
  );
}
