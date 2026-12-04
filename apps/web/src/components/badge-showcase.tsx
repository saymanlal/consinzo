"use client";

import React, { useState } from "react";
import { Eye, Flame, Share2, Sparkles, X } from "lucide-react";
import {
  AchievementMedal,
  Badge3DStage,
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
 * Interactive 3D badge vault: every verified, rare, streak, and legend achievement
 * rendered with holographic foil rims, rarity filters, a live 3D slab inspector modal,
 * and direct PNG-attached social drafting.
 */
export function BadgeShowcase({
  profile,
  earned,
  highlightId,
}: {
  profile: ShowcaseProfile;
  earned: Array<{ achievementId: string; awardedAt: string }>;
  highlightId?: string;
}) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [sharing, setSharing] = useState<{ badgeId?: string } | null>(null);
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

  const previewAwardedAt = previewId ? earnedMap.get(previewId) : undefined;

  return (
    <section aria-labelledby="badges-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="badges-heading" className="text-lg font-semibold text-white">
              3D Achievement Vault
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
            Legend tiers. Click any badge for interactive 3D preview &amp; social image card export.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSharing({})}
          className="cz-btn cz-btn-ghost px-3 py-2 text-xs"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share profile card
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Badge tier filters">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
              filter === f.id
                ? "border-cyan-400/60 bg-cyan-400/15 text-white"
                : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visibleIds.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-xs text-zinc-400">
          No badges match this filter yet. Pass verified engineering &amp; security challenges to
          unlock higher tiers.
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
                        backgroundImage: `radial-gradient(circle at 50% 0%, ${meta.colors[0]}1f, transparent 60%)`,
                      } as React.CSSProperties)
                    : undefined
                }
                className={`cz-card group relative flex flex-col items-center p-4 text-center ${
                  isEarned ? "cz-card-hover" : ""
                } ${highlighted ? "ring-2 ring-cyan-400/70" : ""}`}
              >
                <div className="flex w-full items-center justify-between gap-1 text-[9px] font-mono uppercase tracking-wider">
                  <span
                    className={`rounded-full border px-2 py-0.5 font-semibold ${
                      isEarned
                        ? RARITY_PILL_STYLE[meta.rarity]
                        : "border-white/10 bg-white/[0.03] text-zinc-500"
                    }`}
                  >
                    {meta.rarity}
                  </span>
                  <span className="text-zinc-500">{meta.code}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewId(id)}
                  className="mt-3 cursor-pointer rounded-xl p-1 transition focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                  aria-label={`Preview ${meta.title} in 3D`}
                >
                  <AchievementMedal id={id} earned={isEarned} isNew={highlighted} />
                </button>

                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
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
                    <p className="mt-2 text-[11px] text-emerald-300">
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
                        3D
                      </button>
                      <button
                        type="button"
                        onClick={() => setSharing({ badgeId: id })}
                        className="cz-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
                      >
                        <Share2 className="h-3 w-3" />
                        Share
                      </button>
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
                      Preview 3D
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {previewId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && setPreviewId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="3D Badge Preview"
            className="cz-dark relative w-full max-w-md rounded-2xl border border-white/15 p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewId(null)}
              aria-label="Close preview"
              className="cz-focus absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <Badge3DStage
              id={previewId}
              earned={Boolean(previewAwardedAt)}
              awardedAt={previewAwardedAt}
              username={profile.username}
            />

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {previewAwardedAt ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = previewId;
                    setPreviewId(null);
                    setSharing({ badgeId: id });
                  }}
                  className="cz-btn cz-btn-primary text-xs"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Draft Social Post + Attach Badge Image
                </button>
              ) : (
                <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-zinc-400">
                  Unlock requirement: {getAchievementMeta(previewId).criteria}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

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
