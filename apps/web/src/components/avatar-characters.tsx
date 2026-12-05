import React from "react";
import type { AvatarPreset } from "@/lib/avatars";

/**
 * Character art for the People and Robot avatar sets, drawn inside the shared 120x120
 * avatar frame. Pure shapes only (no text, filters or CSS), so the same markup renders in
 * the browser and in generated share images.
 */

const INK = "#0b0d14";

export function HumanAvatarArt({ preset }: { preset: AvatarPreset }) {
  const look = preset.look ?? {};
  const skin = look.skin ?? "#e8b48c";
  const hair = look.hair ?? "#2a1c14";
  const style = look.hairStyle ?? "short";
  const extras = look.extras ?? [];
  const top = preset.accent;

  return (
    <g>
      {/* Hair and headwear that sit behind the face */}
      {style === "long" && (
        <path d="M33 58 Q30 20 60 20 Q90 20 87 58 L90 98 Q60 106 30 98 Z" fill={hair} />
      )}
      {style === "hood" && (
        <path d="M26 104 Q20 16 60 15 Q100 16 94 104 Z" fill={top} stroke={INK} strokeOpacity="0.25" />
      )}
      {style === "scarf" && (
        <path d="M30 104 Q24 18 60 17 Q96 18 90 104 Z" fill={preset.secondary} />
      )}
      {style === "afro" && <circle cx="60" cy="42" r="31" fill={hair} />}

      {/* Shoulders and neck */}
      <path d="M20 120 Q20 90 60 90 Q100 90 100 120 Z" fill={top} />
      <path d="M48 120 Q60 104 72 120 Z" fill={INK} fillOpacity="0.22" />
      <rect x="52" y="72" width="16" height="22" rx="6" fill={skin} />
      <rect x="52" y="78" width="16" height="8" fill={INK} fillOpacity="0.14" />

      {/* Head */}
      <ellipse cx="60" cy="54" rx="21" ry="24" fill={skin} />
      <circle cx="38.5" cy="56" r="4" fill={skin} />
      <circle cx="81.5" cy="56" r="4" fill={skin} />

      {/* Hair in front of the face */}
      {(style === "short" || style === "long" || style === "bun") && (
        <path d="M38 54 Q35 27 60 27 Q85 27 82 54 Q77 39 60 39 Q43 39 38 54 Z" fill={hair} />
      )}
      {style === "bun" && <circle cx="60" cy="21" r="9" fill={hair} />}
      {style === "afro" && (
        <path d="M38 54 Q36 30 60 30 Q84 30 82 54 Q76 42 60 42 Q44 42 38 54 Z" fill={hair} />
      )}
      {style === "curly" && (
        <g fill={hair}>
          <circle cx="42" cy="40" r="9" />
          <circle cx="52" cy="31" r="9" />
          <circle cx="64" cy="29" r="9" />
          <circle cx="75" cy="35" r="9" />
          <circle cx="81" cy="46" r="7" />
          <circle cx="38" cy="50" r="6" />
        </g>
      )}
      {style === "mohawk" && (
        <g>
          <path d="M39 50 Q38 32 60 31 Q82 32 81 50 Q74 40 60 40 Q46 40 39 50 Z" fill={hair} fillOpacity="0.45" />
          <path d="M53 42 L55 12 L65 12 L67 42 Q60 38 53 42 Z" fill={preset.secondary} />
        </g>
      )}
      {style === "cap" && (
        <g>
          <path d="M37 46 Q36 23 60 23 Q84 23 83 46 Z" fill={preset.secondary} />
          <path d="M36 44 H78 Q92 45 98 52 Q80 50 36 50 Z" fill={preset.secondary} />
          <path d="M36 44 H78 Q92 45 98 52 Q80 50 36 50 Z" fill={INK} fillOpacity="0.28" />
        </g>
      )}
      {style === "hood" && (
        <path d="M39 52 Q37 30 60 30 Q83 30 81 52 Q75 41 60 41 Q45 41 39 52 Z" fill={hair} />
      )}
      {style === "scarf" && (
        <path
          d="M36 60 Q32 26 60 25 Q88 26 84 60 Q82 40 60 38 Q38 40 36 60 Z"
          fill={preset.secondary}
        />
      )}

      {/* Face */}
      {extras.includes("beard") && (
        <path d="M40 58 Q41 82 60 82 Q79 82 80 58 Q74 69 60 69 Q46 69 40 58 Z" fill={hair} />
      )}
      {!extras.includes("shades") && (
        <g fill={INK}>
          <circle cx="51" cy="55" r="2.6" />
          <circle cx="69" cy="55" r="2.6" />
        </g>
      )}
      <path
        d="M52 66 Q60 72 68 66"
        fill="none"
        stroke={extras.includes("beard") ? "#f8fafc" : INK}
        strokeOpacity={extras.includes("beard") ? 0.75 : 0.7}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {extras.includes("glasses") && (
        <g fill="none" stroke="#f8fafc" strokeWidth="2">
          <rect x="43" y="49" width="14" height="11" rx="4" />
          <rect x="63" y="49" width="14" height="11" rx="4" />
          <line x1="57" y1="54" x2="63" y2="54" />
        </g>
      )}
      {extras.includes("shades") && (
        <g>
          <rect x="42" y="49" width="16" height="10" rx="3" fill={INK} />
          <rect x="62" y="49" width="16" height="10" rx="3" fill={INK} />
          <rect x="57" y="51" width="6" height="2.5" fill={INK} />
          <rect x="44" y="51" width="6" height="2" rx="1" fill={preset.secondary} fillOpacity="0.9" />
          <rect x="64" y="51" width="6" height="2" rx="1" fill={preset.secondary} fillOpacity="0.9" />
        </g>
      )}
      {extras.includes("headphones") && (
        <g>
          <path d="M36 56 Q34 20 60 20 Q86 20 84 56" fill="none" stroke={INK} strokeWidth="5" />
          <rect x="30" y="48" width="10" height="18" rx="4" fill={preset.secondary} />
          <rect x="80" y="48" width="10" height="18" rx="4" fill={preset.secondary} />
        </g>
      )}
    </g>
  );
}

export function RobotAvatarArt({ preset }: { preset: AvatarPreset }) {
  const look = preset.look ?? {};
  const head = look.head ?? "square";
  const eyes = look.eyes ?? "leds";
  const mouth = look.mouth ?? "grill";
  const antenna = look.antenna ?? "single";
  const metal = look.metal ?? "#cbd5e1";
  const glow = preset.accent;

  return (
    <g>
      {/* Antennae */}
      {antenna === "single" && (
        <g>
          <line x1="60" y1="32" x2="60" y2="16" stroke={metal} strokeWidth="3" />
          <circle cx="60" cy="14" r="5" fill={glow} />
        </g>
      )}
      {antenna === "double" && (
        <g>
          <line x1="46" y1="34" x2="40" y2="16" stroke={metal} strokeWidth="3" />
          <line x1="74" y1="34" x2="80" y2="16" stroke={metal} strokeWidth="3" />
          <circle cx="40" cy="15" r="4" fill={glow} />
          <circle cx="80" cy="15" r="4" fill={preset.secondary} />
        </g>
      )}
      {antenna === "dish" && (
        <g>
          <line x1="60" y1="32" x2="60" y2="20" stroke={metal} strokeWidth="3" />
          <path d="M46 14 Q60 28 74 14 Z" fill={glow} />
        </g>
      )}

      {/* Shoulders and neck */}
      <path d="M22 120 Q22 96 44 96 H76 Q98 96 98 120 Z" fill={metal} fillOpacity="0.85" />
      <rect x="52" y="82" width="16" height="16" fill={INK} fillOpacity="0.55" />
      <circle cx="60" cy="108" r="5" fill={glow} />

      {/* Ears */}
      <rect x="22" y="50" width="8" height="18" rx="3" fill={preset.secondary} />
      <rect x="90" y="50" width="8" height="18" rx="3" fill={preset.secondary} />

      {/* Head */}
      {head === "square" && <rect x="30" y="32" width="60" height="54" rx="10" fill={metal} />}
      {head === "round" && <ellipse cx="60" cy="59" rx="31" ry="28" fill={metal} />}
      {head === "dome" && <path d="M30 86 V56 Q30 30 60 30 Q90 30 90 56 V86 Z" fill={metal} />}
      {head === "hex" && (
        <polygon points="60,29 90,44 90,74 60,89 30,74 30,44" fill={metal} />
      )}
      {/* Face plate */}
      <rect x="37" y="42" width="46" height="34" rx="8" fill={INK} fillOpacity="0.9" />

      {/* Eyes */}
      {eyes === "leds" && (
        <g fill={glow}>
          <circle cx="49" cy="54" r="5.5" />
          <circle cx="71" cy="54" r="5.5" />
          <circle cx="50.5" cy="52.5" r="1.6" fill="#ffffff" />
          <circle cx="72.5" cy="52.5" r="1.6" fill="#ffffff" />
        </g>
      )}
      {eyes === "visor" && <rect x="41" y="49" width="38" height="9" rx="4.5" fill={glow} />}
      {eyes === "cyclops" && (
        <g>
          <circle cx="60" cy="55" r="9" fill={glow} />
          <circle cx="60" cy="55" r="4" fill={INK} />
          <circle cx="62" cy="53" r="1.5" fill="#ffffff" />
        </g>
      )}
      {eyes === "squares" && (
        <g fill={glow}>
          <rect x="43" y="49" width="11" height="10" rx="2" />
          <rect x="66" y="49" width="11" height="10" rx="2" />
        </g>
      )}
      {eyes === "happy" && (
        <g fill="none" stroke={glow} strokeWidth="3" strokeLinecap="round">
          <path d="M43 57 Q49 48 55 57" />
          <path d="M65 57 Q71 48 77 57" />
        </g>
      )}

      {/* Mouth */}
      {mouth === "grill" && (
        <g stroke={preset.secondary} strokeWidth="2" strokeLinecap="round">
          <line x1="49" y1="65" x2="49" y2="71" />
          <line x1="54.5" y1="65" x2="54.5" y2="71" />
          <line x1="60" y1="65" x2="60" y2="71" />
          <line x1="65.5" y1="65" x2="65.5" y2="71" />
          <line x1="71" y1="65" x2="71" y2="71" />
        </g>
      )}
      {mouth === "smile" && (
        <path
          d="M50 66 Q60 73 70 66"
          fill="none"
          stroke={preset.secondary}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
      {mouth === "line" && (
        <line
          x1="50"
          y1="68"
          x2="70"
          y2="68"
          stroke={preset.secondary}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
