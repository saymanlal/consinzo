"use client";

import React, { useId, useState } from "react";
import { getAvatarPreset, type AvatarPreset } from "@/lib/avatars";

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}

function PresetSvgArtwork({ preset }: { preset: AvatarPreset }) {
  const uid = useId().replace(/:/g, "");
  const gradBg = `cz-av-bg-${uid}`;
  const gradAccent = `cz-av-ac-${uid}`;
  const glowId = `cz-av-gl-${uid}`;

  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={gradBg} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={preset.bg[0]} />
          <stop offset="100%" stopColor={preset.bg[1]} />
        </linearGradient>
        <linearGradient id={gradAccent} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={preset.accent} />
          <stop offset="100%" stopColor={preset.secondary} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor={preset.accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={preset.bg[1]} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" fill={`url(#${gradBg})`} />
      <circle cx="60" cy="48" r="56" fill={`url(#${glowId})`} />

      {preset.motif === "cyber-prism" && (
        <g>
          <polygon points="60,16 98,44 84,96 36,96 22,44" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="3" />
          <polygon points="60,16 98,44 60,58" fill={preset.accent} fillOpacity="0.32" />
          <polygon points="60,16 22,44 60,58" fill={preset.secondary} fillOpacity="0.45" />
          <polygon points="60,58 84,96 36,96" fill={`url(#${gradAccent})`} fillOpacity="0.72" />
          <circle cx="60" cy="58" r="6" fill="#ffffff" />
        </g>
      )}

      {preset.motif === "aurora-orb" && (
        <g>
          <path d="M10 78 Q38 28 65 56 T112 36" fill="none" stroke={preset.accent} strokeWidth="6" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M8 90 Q45 45 74 68 T115 52" fill="none" stroke={preset.secondary} strokeWidth="4" strokeLinecap="round" strokeOpacity="0.75" />
          <circle cx="60" cy="56" r="24" fill={`url(#${gradAccent})`} fillOpacity="0.88" />
          <circle cx="52" cy="48" r="7" fill="#ffffff" fillOpacity="0.45" />
        </g>
      )}

      {preset.motif === "obsidian-visor" && (
        <g>
          <path d="M28 52 C28 30 92 30 92 52 L92 78 C92 94 74 102 60 102 C46 102 28 94 28 78 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="2.5" />
          <path d="M32 54 L88 54 L82 68 L38 68 Z" fill={`url(#${gradAccent})`} />
          <line x1="42" y1="60" x2="78" y2="60" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.85" />
          <polygon points="60,24 68,36 52,36" fill={preset.accent} />
        </g>
      )}

      {preset.motif === "neon-fox" && (
        <g>
          <polygon points="24,26 48,44 26,64" fill={preset.accent} fillOpacity="0.85" />
          <polygon points="96,26 72,44 94,64" fill={preset.secondary} fillOpacity="0.85" />
          <polygon points="26,64 60,98 94,64 72,44 48,44" fill={`url(#${gradAccent})`} />
          <polygon points="48,44 60,98 72,44" fill="#ffffff" fillOpacity="0.16" />
          <circle cx="46" cy="62" r="4" fill="#09090b" />
          <circle cx="74" cy="62" r="4" fill="#09090b" />
          <polygon points="55,82 65,82 60,90" fill="#09090b" />
        </g>
      )}

      {preset.motif === "sol-helix" && (
        <g>
          <circle cx="60" cy="60" r="34" fill="none" stroke={preset.accent} strokeWidth="2" strokeOpacity="0.4" />
          <circle cx="60" cy="60" r="24" fill="none" stroke={preset.secondary} strokeWidth="2.5" strokeOpacity="0.7" />
          <circle cx="60" cy="60" r="14" fill={`url(#${gradAccent})`} />
          <path d="M60 16 L60 32 M60 88 L60 104 M16 60 L32 60 M88 60 L104 60" stroke={preset.accent} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {preset.motif === "holo-lotus" && (
        <g>
          <ellipse cx="60" cy="62" rx="14" ry="34" fill={`url(#${gradAccent})`} fillOpacity="0.9" />
          <ellipse cx="60" cy="62" rx="14" ry="34" transform="rotate(-34 60 72)" fill={preset.accent} fillOpacity="0.55" />
          <ellipse cx="60" cy="62" rx="14" ry="34" transform="rotate(34 60 72)" fill={preset.secondary} fillOpacity="0.55" />
          <circle cx="60" cy="70" r="7" fill="#ffffff" fillOpacity="0.9" />
        </g>
      )}

      {preset.motif === "monolith-hex" && (
        <g>
          <polygon points="60,18 96,39 96,81 60,102 24,81 24,39" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="4" />
          <polygon points="60,34 82,47 60,60 38,47" fill={preset.accent} fillOpacity="0.9" />
          <polygon points="38,47 60,60 60,86 38,73" fill={preset.secondary} fillOpacity="0.7" />
          <polygon points="82,47 82,73 60,86 60,60" fill={preset.accent} fillOpacity="0.4" />
        </g>
      )}

      {preset.motif === "crimson-core" && (
        <g>
          <polygon points="60,16 74,46 104,60 74,74 60,104 46,74 16,60 46,46" fill={`url(#${gradAccent})`} fillOpacity="0.88" />
          <circle cx="60" cy="60" r="14" fill="#09090b" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx="60" cy="60" r="6" fill={preset.accent} />
        </g>
      )}

      {preset.motif === "quantum-node" && (
        <g>
          <ellipse cx="60" cy="60" rx="40" ry="16" transform="rotate(30 60 60)" fill="none" stroke={preset.accent} strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="40" ry="16" transform="rotate(-30 60 60)" fill="none" stroke={preset.secondary} strokeWidth="2.5" />
          <circle cx="60" cy="60" r="11" fill={`url(#${gradAccent})`} />
          <circle cx="90" cy="43" r="4" fill="#ffffff" />
          <circle cx="30" cy="77" r="4" fill="#ffffff" />
        </g>
      )}

      {preset.motif === "ember-wolf" && (
        <g>
          <polygon points="26,22 46,46 28,74" fill={preset.secondary} />
          <polygon points="94,22 74,46 92,74" fill={preset.accent} />
          <polygon points="28,74 60,102 92,74 74,46 46,46" fill={`url(#${gradAccent})`} />
          <polygon points="44,62 54,66 44,70" fill="#09090b" />
          <polygon points="76,62 66,66 76,70" fill="#09090b" />
          <polygon points="56,84 64,84 60,92" fill="#09090b" />
        </g>
      )}

      {preset.motif === "zenith-halo" && (
        <g>
          <circle cx="60" cy="66" r="24" fill="#09090b" stroke={`url(#${gradAccent})`} strokeWidth="4" />
          <ellipse cx="60" cy="36" rx="30" ry="8" fill="none" stroke={preset.secondary} strokeWidth="3.5" />
          <circle cx="60" cy="66" r="10" fill={preset.accent} fillOpacity="0.85" />
        </g>
      )}

      {preset.motif === "zk-lattice" && (
        <g>
          <g stroke={preset.accent} strokeOpacity="0.45" strokeWidth="1.5">
            <line x1="30" y1="24" x2="30" y2="96" />
            <line x1="60" y1="24" x2="60" y2="96" />
            <line x1="90" y1="24" x2="90" y2="96" />
            <line x1="24" y1="36" x2="96" y2="36" />
            <line x1="24" y1="60" x2="96" y2="60" />
            <line x1="24" y1="84" x2="96" y2="84" />
          </g>
          <circle cx="30" cy="36" r="5" fill={preset.accent} />
          <circle cx="60" cy="60" r="8" fill={`url(#${gradAccent})`} />
          <circle cx="90" cy="36" r="5" fill={preset.secondary} />
          <circle cx="90" cy="84" r="5" fill={preset.accent} />
          <circle cx="30" cy="84" r="5" fill={preset.secondary} />
        </g>
      )}
    </svg>
  );
}

/**
 * Renders user avatar: custom uploaded/linked photo, curated aesthetic preset SVG artwork,
 * or deterministic gradient monogram fallback.
 */
export function Avatar({
  username,
  displayName,
  avatarUrl,
  className = "h-20 w-20 text-2xl",
}: {
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const preset = getAvatarPreset(avatarUrl);
  const showCustomImg =
    !preset &&
    !imgError &&
    Boolean(avatarUrl && (avatarUrl.startsWith("https://") || avatarUrl.startsWith("data:image/")));

  if (preset) {
    return (
      <span
        aria-hidden
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl ring-1 ring-white/25 shadow-lg ${className}`}
      >
        <PresetSvgArtwork preset={preset} />
      </span>
    );
  }

  if (showCustomImg && avatarUrl) {
    return (
      <span
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/25 shadow-lg ${className}`}
      >
        <img
          src={avatarUrl}
          alt={displayName || username}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const h = hash(username);
  const a = h % 360;
  const b = (a + 70 + ((h >> 9) % 80)) % 360;
  const initials =
    displayName
      .replace(/[^\p{L}\p{N} ]/gu, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || username.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl font-semibold text-white ring-1 ring-white/20 ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${a} 75% 52%), hsl(${b} 80% 42%))` }}
    >
      {initials}
    </span>
  );
}
