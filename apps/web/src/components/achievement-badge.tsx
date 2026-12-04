"use client";

import React, { useState } from "react";
import {
  Braces,
  CheckCheck,
  Coins,
  Crown,
  Flame,
  Gem,
  Landmark,
  Layers,
  Lock,
  Rotate3d,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  getAchievementMeta,
  type AchievementIcon,
  type AchievementRarity,
} from "@/lib/achievements";

const ICONS: Record<AchievementIcon, LucideIcon> = {
  check: CheckCheck,
  coins: Coins,
  shield: ShieldCheck,
  landmark: Landmark,
  swords: Swords,
  trophy: Trophy,
  braces: Braces,
  star: Star,
  flame: Flame,
  zap: Zap,
  crown: Crown,
  gem: Gem,
  sparkles: Sparkles,
  target: Target,
  layers: Layers,
};

export const RARITY_PILL_STYLE: Record<AchievementRarity, string> = {
  Core: "border-emerald-400/35 bg-emerald-400/10 text-emerald-300",
  Rare: "border-cyan-400/40 bg-cyan-400/15 text-cyan-200",
  Epic: "border-violet-400/45 bg-violet-500/20 text-violet-200",
  Streak: "border-orange-400/50 bg-orange-500/20 text-orange-200",
  Legend: "border-amber-300/60 bg-gradient-to-r from-amber-400/25 to-fuchsia-500/25 text-amber-200",
};

/** 3D hexagonal/holographic medallion for one achievement. Locked badges stay matte with padlock. */
export function AchievementMedal({
  id,
  earned = true,
  size = "md",
  isNew = false,
}: {
  id: string;
  earned?: boolean;
  size?: "sm" | "md" | "lg";
  isNew?: boolean;
}) {
  const meta = getAchievementMeta(id);
  const Icon = earned ? ICONS[meta.icon] : Lock;
  const width = size === "lg" ? "w-28" : size === "sm" ? "w-12" : "w-20";
  const rarityClass = earned ? `cz-medal-${meta.rarity.toLowerCase()}` : "";

  return (
    <div
      className={`cz-medal ${width} ${earned ? "cz-medal-earned" : "cz-medal-locked"} ${rarityClass} ${
        isNew ? "cz-medal-new" : ""
      }`}
      style={
        {
          "--m1": meta.colors[0],
          "--m2": meta.colors[1],
          "--foil": meta.foilColor,
        } as React.CSSProperties
      }
      role="img"
      aria-label={`${meta.title} (${meta.rarity})${earned ? "" : " (locked)"}`}
    >
      {earned && <div className="cz-medal-orbit" aria-hidden />}
      <div className="cz-medal-face" />
      <Icon className="cz-medal-icon" strokeWidth={1.75} aria-hidden />
    </div>
  );
}

/** Pointer-reactive 3D collector slab with dynamic holographic glare and 360-spin preview toggle. */
export function Badge3DStage({
  id,
  earned = true,
  awardedAt,
  username,
}: {
  id: string;
  earned?: boolean;
  awardedAt?: string;
  username?: string;
}) {
  const meta = getAchievementMeta(id);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 32 });
  const [spinning, setSpinning] = useState(false);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (spinning) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 22,
      ry: (px - 0.5) * 26,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  }

  function resetTilt() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 32 });
  }

  return (
    <div className="space-y-3">
      <div className="cz-slab-stage mx-auto w-full max-w-[340px]">
        <div
          onMouseMove={handleMove}
          onMouseLeave={resetTilt}
          style={
            {
              "--rx": `${tilt.rx}deg`,
              "--ry": `${tilt.ry}deg`,
              "--gx": `${tilt.gx}%`,
              "--gy": `${tilt.gy}%`,
              backgroundImage: earned
                ? `radial-gradient(circle at 20% 0%, ${meta.colors[0]}2b, transparent 58%), radial-gradient(circle at 90% 95%, ${meta.colors[1]}28, transparent 58%), linear-gradient(155deg, #16161d, #09090d)`
                : "linear-gradient(155deg, #161619, #0a0a0c)",
            } as React.CSSProperties
          }
          className={`cz-slab-3d ${spinning ? "cz-slab-3d-spinning" : ""} overflow-hidden rounded-2xl border p-6 shadow-2xl ${
            earned ? "border-white/20" : "border-white/10"
          }`}
        >
          <div className="cz-slab-glare" aria-hidden />
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.18em]">
            <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${RARITY_PILL_STYLE[meta.rarity]}`}>
              {meta.rarity}
            </span>
            <span className="text-zinc-400">{meta.code}</span>
          </div>

          <div className="cz-slab-layer-pop my-6 flex justify-center">
            <AchievementMedal id={id} earned={earned} size="lg" isNew={earned} />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              {meta.track} Track
            </p>
            <h3 className="mt-1 text-lg font-bold tracking-tight text-white">{meta.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{meta.description}</p>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-zinc-400">
              <span>{username ? `@${username}` : "CONSINZO"}</span>
              <span>
                {earned && awardedAt
                  ? `VERIFIED ${new Date(awardedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC",
                    })}`
                  : meta.criteria}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400">
        <button
          type="button"
          onClick={() => setSpinning((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
        >
          <Rotate3d className="h-3.5 w-3.5 text-cyan-300" />
          {spinning ? "Pause 3D Spin" : "360° 3D Turntable"}
        </button>
        <span className="hidden sm:inline">Move pointer over slab for holographic tilt</span>
      </div>
    </div>
  );
}
