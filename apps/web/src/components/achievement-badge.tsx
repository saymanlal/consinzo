"use client";

import React, { useId, useState } from "react";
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
  Pause,
  RotateCw,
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
  type AchievementMeta,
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

/** Multi-layered Web3 SVG bezel sculpted per rarity tier (Legend, Streak, Epic, Rare, Core). */
function ProWeb3CrestSvg({
  meta,
  earned,
}: {
  meta: AchievementMeta;
  earned: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const gRim = `cz-rim-${uid}`;
  const gCore = `cz-core-${uid}`;
  const gSheen = `cz-sheen-${uid}`;

  const c1 = earned ? meta.colors[0] : "#52525b";
  const c2 = earned ? meta.colors[1] : "#27272a";
  const foil = earned ? meta.foilColor : "#71717a";

  return (
    <svg viewBox="0 0 180 180" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="50%" stopColor={foil} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
        <radialGradient id={gCore} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={earned ? `${c1}30` : "#27272a"} />
          <stop offset="55%" stopColor="#121218" />
          <stop offset="100%" stopColor="#07070a" />
        </radialGradient>
        <linearGradient id={gSheen} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer silhouette & engraved ring geometry by rarity */}
      {meta.rarity === "Legend" && (
        <g>
          {/* Crowned 12-point sovereign star-seal */}
          <polygon
            points="90,4 114,22 144,16 154,46 176,66 164,94 176,122 150,140 142,166 112,164 90,176 68,164 38,166 30,140 4,122 16,94 4,66 26,46 36,16 66,22"
            fill={`url(#${gRim})`}
          />
          <circle cx="90" cy="90" r="68" fill={`url(#${gCore})`} stroke={foil} strokeOpacity="0.6" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="58" fill="none" stroke={c1} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 5" />
          {/* Cardinal diamond studs */}
          <polygon points="90,16 95,23 90,30 85,23" fill="#ffffff" />
          <polygon points="90,150 95,157 90,164 85,157" fill={c1} />
          <polygon points="16,90 23,85 30,90 23,95" fill={foil} />
          <polygon points="150,90 157,85 164,90 157,95" fill={c2} />
        </g>
      )}

      {meta.rarity === "Streak" && (
        <g>
          {/* Aerodynamic reactor shield with winged energy chamfers */}
          <polygon
            points="90,8 158,34 148,108 122,152 90,174 58,152 32,108 22,34"
            fill={`url(#${gRim})`}
          />
          <polygon
            points="90,18 147,40 138,104 115,143 90,162 65,143 42,104 33,40"
            fill={`url(#${gCore})`}
            stroke={foil}
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          {/* Winged kinetic arc ribs */}
          <path d="M40 62 Q90 36 140 62" fill="none" stroke={c1} strokeWidth="2.5" strokeOpacity="0.65" />
          <path d="M48 118 Q90 144 132 118" fill="none" stroke={c2} strokeWidth="2.5" strokeOpacity="0.65" />
          <circle cx="90" cy="90" r="46" fill="none" stroke={foil} strokeOpacity="0.3" strokeWidth="1.2" strokeDasharray="8 4" />
        </g>
      )}

      {meta.rarity === "Epic" && (
        <g>
          {/* Cyber double-chamfered octagon with PCB laser traces */}
          <polygon
            points="54,10 126,10 170,54 170,126 126,170 54,170 10,126 10,54"
            fill={`url(#${gRim})`}
          />
          <polygon
            points="58,20 122,20 160,58 160,122 122,160 58,160 20,122 20,58"
            fill={`url(#${gCore})`}
            stroke={foil}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          {/* Corner PCB trace paths & rivets */}
          <path d="M26 62 H42 L54 74 M154 62 H138 L126 74 M26 118 H42 L54 106 M154 118 H138 L126 106" fill="none" stroke={c1} strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="58" cy="28" r="2.5" fill={foil} />
          <circle cx="122" cy="28" r="2.5" fill={foil} />
          <circle cx="58" cy="152" r="2.5" fill={c2} />
          <circle cx="122" cy="152" r="2.5" fill={c2} />
        </g>
      )}

      {meta.rarity === "Rare" && (
        <g>
          {/* Chamfered hexagon protocol token with radial etched circuit tracks */}
          <polygon
            points="90,8 161,49 161,131 90,172 19,131 19,49"
            fill={`url(#${gRim})`}
          />
          <polygon
            points="90,19 151,54 151,126 90,161 29,126 29,54"
            fill={`url(#${gCore})`}
            stroke={foil}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          {/* Radial PCB circuit lines */}
          <line x1="90" y1="22" x2="90" y2="48" stroke={c1} strokeOpacity="0.45" strokeWidth="1.5" />
          <line x1="90" y1="132" x2="90" y2="158" stroke={c2} strokeOpacity="0.45" strokeWidth="1.5" />
          <line x1="33" y1="57" x2="54" y2="69" stroke={c1} strokeOpacity="0.4" strokeWidth="1.5" />
          <line x1="147" y1="57" x2="126" y2="69" stroke={c2} strokeOpacity="0.4" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="46" fill="none" stroke={c1} strokeOpacity="0.35" strokeWidth="1" />
        </g>
      )}

      {meta.rarity === "Core" && (
        <g>
          {/* Clean brushed protocol seal with dotted outer track */}
          <circle cx="90" cy="90" r="80" fill={`url(#${gRim})`} />
          <circle cx="90" cy="90" r="70" fill={`url(#${gCore})`} stroke={foil} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="56" fill="none" stroke={c1} strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="2 6" />
        </g>
      )}

      {/* Subtle diagonal glass reflection */}
      <path d="M22 60 Q70 20 138 30 L110 85 Q65 65 22 92 Z" fill={`url(#${gSheen})`} />
    </svg>
  );
}

/** Pro Web3 collector crest for an achievement tier. Locked items show darkened wireframe crest + padlock corner. */
export function AchievementMedal({
  id,
  earned = true,
  size = "md",
  isNew = false,
}: {
  id: string;
  earned?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  isNew?: boolean;
}) {
  const meta = getAchievementMeta(id);
  const Icon = ICONS[meta.icon];
  const width =
    size === "xl" ? "w-52 sm:w-56" : size === "lg" ? "w-28" : size === "sm" ? "w-12" : "w-24";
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
      <ProWeb3CrestSvg meta={meta} earned={earned} />
      <Icon
        className="cz-medal-icon"
        strokeWidth={1.75}
        style={{ color: earned ? "#ffffff" : "#71717a" }}
        aria-hidden
      />
      {!earned && (
        <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full border border-zinc-600 bg-zinc-950 text-zinc-400">
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
}

/**
 * Pure floating emblem component preview (zero rectangular card chrome, zero 3D copy).
 * Reacts smoothly to pointer coordinates and supports continuous Auto Rotate.
 */
export function BadgePreviewStage({
  id,
  earned = true,
}: {
  id: string;
  earned?: boolean;
}) {
  const meta = getAchievementMeta(id);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 32 });
  const [rotating, setRotating] = useState(true);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    setRotating(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 26,
      ry: (px - 0.5) * 30,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  }

  function resetTilt() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 32 });
  }

  return (
    <div className="flex flex-col items-center">
      <div
        onMouseMove={handleMove}
        onMouseLeave={resetTilt}
        className="cz-crest-stage relative flex h-64 w-64 items-center justify-center rounded-full"
        style={{
          background: earned
            ? `radial-gradient(circle, ${meta.colors[0]}2e 0%, ${meta.colors[1]}14 48%, transparent 72%)`
            : "radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 65%)",
        }}
      >
        <div
          style={
            {
              "--rx": `${tilt.rx}deg`,
              "--ry": `${tilt.ry}deg`,
              "--gx": `${tilt.gx}%`,
              "--gy": `${tilt.gy}%`,
            } as React.CSSProperties
          }
          className={`cz-crest-object ${rotating ? "cz-crest-rotating" : ""}`}
        >
          <AchievementMedal id={id} earned={earned} size="xl" isNew={earned} />
          {earned && <div className="cz-crest-glint" aria-hidden />}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setRotating((v) => !v)}
        className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-cyan-400/50 hover:text-white"
      >
        {rotating ? <Pause className="h-3 w-3 text-cyan-300" /> : <RotateCw className="h-3 w-3 text-cyan-300" />}
        {rotating ? "Pause Motion" : "Auto Rotate"}
      </button>
    </div>
  );
}
