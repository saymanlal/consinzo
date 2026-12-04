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
        <radialGradient id={glowId} cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor={preset.accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={preset.bg[1]} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" fill={`url(#${gradBg})`} />
      <circle cx="60" cy="48" r="58" fill={`url(#${glowId})`} />
      {/* Subtle architectural corner frame */}
      <rect
        x="6"
        y="6"
        width="108"
        height="108"
        rx="18"
        fill="none"
        stroke={preset.accent}
        strokeOpacity="0.2"
        strokeWidth="1"
      />

      {preset.motif === "eth-diamond" && (
        <g>
          <polygon points="60,16 88,58 60,74" fill={preset.accent} fillOpacity="0.92" />
          <polygon points="60,16 32,58 60,74" fill={preset.secondary} fillOpacity="0.82" />
          <polygon points="60,80 88,63 60,104" fill={preset.accent} fillOpacity="0.88" />
          <polygon points="60,80 32,63 60,104" fill={preset.secondary} fillOpacity="0.65" />
          <polyline points="32,58 60,46 88,58" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
        </g>
      )}

      {preset.motif === "sol-velocity" && (
        <g>
          <polygon points="26,32 88,32 98,44 36,44" fill={`url(#${gradAccent})`} />
          <polygon points="32,54 94,54 84,66 22,66" fill={preset.secondary} fillOpacity="0.9" />
          <polygon points="26,76 88,76 98,88 36,88" fill={preset.accent} />
        </g>
      )}

      {preset.motif === "near-bos" && (
        <g>
          <path
            d="M34 86 V34 L76 86 V34"
            fill="none"
            stroke={`url(#${gradAccent})`}
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="34" r="6" fill="#fff" />
          <circle cx="76" cy="86" r="6" fill={preset.accent} />
          <circle cx="88" cy="34" r="4" fill={preset.secondary} fillOpacity="0.7" />
        </g>
      )}

      {preset.motif === "arb-orbit" && (
        <g>
          <circle cx="60" cy="60" r="40" fill="none" stroke={preset.secondary} strokeOpacity="0.3" strokeWidth="2" strokeDasharray="6 4" />
          <polygon points="60,20 94,40 94,80 60,100 26,80 26,40" fill="none" stroke={preset.accent} strokeWidth="3.5" />
          <path d="M44 78 L60 36 L76 78 M50 66 H70" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {preset.motif === "base-beacon" && (
        <g>
          <circle cx="60" cy="60" r="42" fill="none" stroke={preset.accent} strokeOpacity="0.35" strokeWidth="2" />
          <circle cx="60" cy="60" r="28" fill={`url(#${gradAccent})`} />
          <rect x="60" y="57" width="32" height="6" rx="3" fill={preset.bg[0]} />
          <circle cx="60" cy="60" r="8" fill={preset.secondary} fillOpacity="0.9" />
        </g>
      )}

      {preset.motif === "poly-zk" && (
        <g>
          <polygon points="44,32 64,44 64,68 44,80 24,68 24,44" fill="none" stroke={preset.accent} strokeWidth="4" />
          <polygon points="76,40 96,52 96,76 76,88 56,76 56,52" fill="none" stroke={preset.secondary} strokeWidth="4" />
          <circle cx="60" cy="60" r="5" fill="#fff" />
        </g>
      )}

      {preset.motif === "bnb-forge" && (
        <g>
          <polygon points="60,20 82,42 60,64 38,42" fill="none" stroke={preset.accent} strokeWidth="5" />
          <polygon points="60,56 82,78 60,100 38,78" fill="none" stroke={preset.secondary} strokeWidth="5" />
          <polygon points="24,60 34,50 44,60 34,70" fill={preset.accent} />
          <polygon points="76,60 86,50 96,60 86,70" fill={preset.accent} />
          <polygon points="60,50 70,60 60,70 50,60" fill="#fff" />
        </g>
      )}

      {preset.motif === "monad-parallel" && (
        <g>
          <rect x="34" y="34" width="52" height="52" rx="14" transform="rotate(45 60 60)" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="8" />
          <rect x="46" y="46" width="28" height="28" rx="8" transform="rotate(45 60 60)" fill={preset.bg[0]} stroke={preset.secondary} strokeWidth="2.5" />
        </g>
      )}

      {preset.motif === "stark-proof" && (
        <g>
          <path d="M22 86 Q56 18 98 34" fill="none" stroke={preset.secondary} strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="60,22 66,48 92,54 66,60 60,86 54,60 28,54 54,48" fill={`url(#${gradAccent})`} />
          <circle cx="88" cy="34" r="5" fill="#fff" />
          <circle cx="28" cy="84" r="4" fill={preset.accent} />
        </g>
      )}

      {preset.motif === "btc-genesis" && (
        <g>
          <rect x="28" y="28" width="64" height="64" rx="16" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="4" />
          <path d="M48 40 V80 M48 42 H64 C71 42 74 47 74 51 C74 55 71 58 64 59 M48 59 H66 C73 59 76 64 76 69 C76 74 72 78 65 78 H48 M54 34 V40 M64 34 V40 M54 80 V86 M64 80 V86" fill="none" stroke={preset.accent} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}

      {preset.motif === "dev-shell" && (
        <g>
          <rect x="18" y="24" width="84" height="72" rx="10" fill="#09090b" stroke="#3f3f46" strokeWidth="2.5" />
          <circle cx="30" cy="35" r="2.8" fill="#ef4444" />
          <circle cx="39" cy="35" r="2.8" fill="#eab308" />
          <circle cx="48" cy="35" r="2.8" fill="#22c55e" />
          <line x1="18" y1="44" x2="102" y2="44" stroke="#27272a" strokeWidth="1.5" />
          <polyline points="32,57 46,66 32,75" fill="none" stroke={preset.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="54" y1="75" x2="78" y2="75" stroke={preset.secondary} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {preset.motif === "dev-solc" && (
        <g>
          <path d="M44 28 C34 28 32 34 32 42 V52 C32 57 28 60 24 60 C28 60 32 63 32 68 V78 C32 86 34 92 44 92" fill="none" stroke={preset.accent} strokeWidth="5" strokeLinecap="round" />
          <path d="M76 28 C86 28 88 34 88 42 V52 C88 57 92 60 96 60 C92 60 88 63 88 68 V78 C88 86 86 92 76 92" fill="none" stroke={preset.accent} strokeWidth="5" strokeLinecap="round" />
          <polygon points="60,40 72,60 60,80 48,60" fill={preset.secondary} />
        </g>
      )}

      {preset.motif === "dev-rust" && (
        <g>
          <circle cx="60" cy="60" r="32" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="7" strokeDasharray="9 5" />
          <circle cx="60" cy="60" r="20" fill="#09090b" stroke={preset.accent} strokeWidth="2.5" />
          <text x="60" y="67" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800" fontFamily="monospace">
            rs
          </text>
        </g>
      )}

      {preset.motif === "dev-bytecode" && (
        <g fontFamily="monospace" fontWeight="700" fontSize="13">
          <text x="22" y="38" fill={preset.accent} fillOpacity="0.5">0x60 0x80</text>
          <text x="22" y="56" fill={preset.secondary}>52 60 04</text>
          <text x="22" y="74" fill="#ffffff">36 10 15</text>
          <text x="22" y="92" fill={preset.accent} fillOpacity="0.65">5F FD 00</text>
          <line x1="16" y1="62" x2="104" y2="62" stroke={preset.accent} strokeWidth="2" strokeOpacity="0.7" />
        </g>
      )}

      {preset.motif === "dev-git" && (
        <g>
          <line x1="42" y1="24" x2="42" y2="96" stroke={preset.secondary} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M42 78 C42 62 78 64 78 44 V32" fill="none" stroke={preset.accent} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="42" cy="30" r="8" fill={preset.secondary} stroke="#09090b" strokeWidth="2.5" />
          <circle cx="78" cy="32" r="8" fill={preset.accent} stroke="#09090b" strokeWidth="2.5" />
          <circle cx="42" cy="86" r="8" fill="#ffffff" stroke="#09090b" strokeWidth="2.5" />
        </g>
      )}

      {preset.motif === "dev-compiler" && (
        <g>
          <polygon points="60,18 98,60 60,102 22,60" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="3.5" />
          <polyline points="42,50 30,60 42,70" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="78,50 90,60 78,70" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="65" y1="42" x2="55" y2="78" stroke={preset.secondary} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {preset.motif === "dev-rpc" && (
        <g>
          <polyline points="16,64 34,64 42,38 54,84 66,30 76,72 86,64 104,64" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="66" cy="30" r="4" fill="#fff" />
        </g>
      )}

      {preset.motif === "dev-stack" && (
        <g>
          <polygon points="60,22 96,40 60,58 24,40" fill={preset.secondary} fillOpacity="0.9" />
          <polyline points="24,60 60,78 96,60" fill="none" stroke={preset.accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="24,78 60,96 96,78" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {preset.motif === "sec-sentinel" && (
        <g>
          <path d="M60 18 L92 32 V58 C92 80 77 96 60 104 C43 96 28 80 28 58 V32 Z" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="4.5" />
          <path d="M60 28 L82 38 V58 C82 74 71 86 60 93 Z" fill={preset.accent} fillOpacity="0.28" />
          <circle cx="60" cy="58" r="10" fill="#09090b" stroke="#fff" strokeWidth="2.5" />
          <circle cx="60" cy="58" r="3.5" fill={preset.accent} />
        </g>
      )}

      {preset.motif === "sec-firewall" && (
        <g>
          <polygon points="60,16 96,38 96,82 60,104 24,82 24,38" fill="none" stroke={preset.accent} strokeWidth="4" />
          <rect x="44" y="54" width="32" height="24" rx="5" fill={`url(#${gradAccent})`} />
          <path d="M50 54 V46 C50 40 70 40 70 46 V54" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="66" r="3.5" fill="#09090b" />
        </g>
      )}

      {preset.motif === "sec-mev" && (
        <g>
          <circle cx="60" cy="60" r="36" fill="none" stroke={preset.accent} strokeOpacity="0.35" strokeWidth="1.8" />
          <circle cx="60" cy="60" r="22" fill="none" stroke={preset.accent} strokeOpacity="0.6" strokeWidth="1.8" />
          <line x1="60" y1="18" x2="60" y2="102" stroke={preset.accent} strokeOpacity="0.35" strokeWidth="1.5" />
          <line x1="18" y1="60" x2="102" y2="60" stroke={preset.accent} strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M60 60 L88 36 A36 36 0 0 1 96 60 Z" fill={preset.accent} fillOpacity="0.4" />
          <circle cx="76" cy="44" r="4" fill={preset.secondary} />
        </g>
      )}

      {preset.motif === "sec-vault" && (
        <g>
          <circle cx="60" cy="60" r="34" fill="none" stroke={preset.secondary} strokeWidth="4" />
          <circle cx="60" cy="60" r="14" fill="none" stroke={preset.accent} strokeWidth="4" />
          <line x1="60" y1="26" x2="60" y2="46" stroke="#fff" strokeWidth="3.5" />
          <line x1="89" y1="77" x2="72" y2="67" stroke="#fff" strokeWidth="3.5" />
          <line x1="31" y1="77" x2="48" y2="67" stroke="#fff" strokeWidth="3.5" />
        </g>
      )}

      {preset.motif === "zk-snark" && (
        <g>
          <rect x="22" y="34" width="22" height="22" rx="5" fill="none" stroke={preset.accent} strokeWidth="3" />
          <rect x="22" y="66" width="22" height="22" rx="5" fill="none" stroke={preset.secondary} strokeWidth="3" />
          <circle cx="84" cy="60" r="14" fill={`url(#${gradAccent})`} />
          <path d="M44 45 H58 V60 H70 M44 77 H58 V60" fill="none" stroke="#fff" strokeWidth="2.5" />
          <text x="84" y="64" textAnchor="middle" fill="#09090b" fontSize="11" fontWeight="800" fontFamily="monospace">
            ZK
          </text>
        </g>
      )}

      {preset.motif === "zk-merkle" && (
        <g>
          <line x1="60" y1="28" x2="38" y2="58" stroke={preset.accent} strokeWidth="2.5" />
          <line x1="60" y1="28" x2="82" y2="58" stroke={preset.accent} strokeWidth="2.5" />
          <line x1="38" y1="58" x2="26" y2="88" stroke={preset.secondary} strokeWidth="2" />
          <line x1="38" y1="58" x2="50" y2="88" stroke={preset.secondary} strokeWidth="2" />
          <line x1="82" y1="58" x2="70" y2="88" stroke={preset.secondary} strokeWidth="2" />
          <line x1="82" y1="58" x2="94" y2="88" stroke={preset.secondary} strokeWidth="2" />
          <circle cx="60" cy="28" r="8" fill="#fff" />
          <circle cx="38" cy="58" r="6" fill={preset.accent} />
          <circle cx="82" cy="58" r="6" fill={preset.accent} />
          <circle cx="26" cy="88" r="4.5" fill={preset.secondary} />
          <circle cx="50" cy="88" r="4.5" fill={preset.secondary} />
          <circle cx="70" cy="88" r="4.5" fill={preset.secondary} />
          <circle cx="94" cy="88" r="4.5" fill={preset.secondary} />
        </g>
      )}

      {preset.motif === "mesh-eclipse" && (
        <g>
          <circle cx="60" cy="60" r="32" fill={`url(#${gradAccent})`} />
          <circle cx="66" cy="56" r="27" fill={preset.bg[0]} />
          <circle cx="60" cy="60" r="33" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
        </g>
      )}

      {preset.motif === "mesh-cybergrid" && (
        <g>
          <circle cx="60" cy="48" r="22" fill={`url(#${gradAccent})`} />
          <rect x="0" y="64" width="120" height="56" fill={preset.bg[0]} fillOpacity="0.88" />
          <g stroke={preset.secondary} strokeOpacity="0.65" strokeWidth="1.5">
            <line x1="10" y1="68" x2="110" y2="68" />
            <line x1="6" y1="80" x2="114" y2="80" />
            <line x1="0" y1="96" x2="120" y2="96" />
            <line x1="60" y1="64" x2="60" y2="120" />
            <line x1="45" y1="64" x2="18" y2="120" />
            <line x1="75" y1="64" x2="102" y2="120" />
          </g>
        </g>
      )}

      {preset.motif === "mesh-liquid" && (
        <g>
          <path d="M0 44 Q32 24 62 46 T120 38" fill="none" stroke={preset.accent} strokeWidth="5" strokeOpacity="0.7" />
          <path d="M0 64 Q36 44 66 66 T120 58" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="6" />
          <path d="M0 84 Q40 66 70 86 T120 78" fill="none" stroke={preset.secondary} strokeWidth="4" strokeOpacity="0.65" />
        </g>
      )}

      {preset.motif === "mesh-prism" && (
        <g>
          <polygon points="60,18 96,39 96,81 60,102 24,81 24,39" fill="none" stroke={`url(#${gradAccent})`} strokeWidth="3.5" />
          <polygon points="60,34 82,47 60,60 38,47" fill={preset.accent} fillOpacity="0.9" />
          <polygon points="38,47 60,60 60,86 38,73" fill={preset.secondary} fillOpacity="0.72" />
          <polygon points="82,47 82,73 60,86 60,60" fill={preset.accent} fillOpacity="0.38" />
        </g>
      )}
    </svg>
  );
}

/**
 * Renders user avatar: custom uploaded/linked photo, Web3/Developer/Security preset SVG,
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
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl ring-1 ring-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${className}`}
      >
        <PresetSvgArtwork preset={preset} />
      </span>
    );
  }

  if (showCustomImg && avatarUrl) {
    return (
      <span
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${className}`}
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
