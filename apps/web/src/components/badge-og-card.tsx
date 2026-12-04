import React from "react";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import type { AchievementMeta } from "@/lib/achievements";

function iconPath(icon: string): string {
  switch (icon) {
    case "crown":
      return "M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z";
    case "flame":
      return "M12 2c.5 4.2-3 6-3 10a5 5 0 0 0 10 0c0-3.2-2-5.7-3.6-7.6-.2 1.8-1.4 3-2.4 3.4.3-2.1-.1-4.1-1-5.8z";
    case "zap":
      return "M13 2L4 14h7l-1 8 10-12h-7l0-8z";
    case "shield":
      return "M12 2l8 3.5v6.2c0 5-3.4 9.6-8 10.8-4.6-1.2-8-5.8-8-10.8V5.5L12 2z";
    case "gem":
      return "M6 3h12l4 6-10 12L2 9l4-6zm3 0l-2 6h10l-2-6H9z";
    case "sparkles":
      return "M12 2l2.2 5.8L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-2.2L12 2z";
    case "coins":
      return "M12 4C7.6 4 4 5.8 4 8s3.6 4 8 4 8-1.8 8-4-3.6-4-8-4zm-8 7v4c0 2.2 3.6 4 8 4s8-1.8 8-4v-4c-1.8 1.4-4.7 2.2-8 2.2S5.8 12.4 4 11z";
    case "landmark":
      return "M12 3L3 8v2h18V8l-9-5zM5 12v6h2v-6H5zm4 0v6h2v-6H9zm4 0v6h2v-6h-2zm4 0v6h2v-6h-2zM3 20v2h18v-2H3z";
    case "swords":
      return "M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6m-3 3l4 4m-1-1l2-2M3 21l3-3";
    case "trophy":
      return "M7 4h10v5a5 5 0 0 1-10 0V4zm-3 2h3v3H4V6zm13 0h3v3h-3V6zm-6 9h2v4h3v2H8v-2h3v-4z";
    case "target":
      return "M12 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-7-7V3zm0 4a5 5 0 1 0 5 5h-2a3 3 0 1 1-3-3V7z";
    case "layers":
      return "M12 3l9 4.5-9 4.5-9-4.5L12 3zm-9 9l9 4.5 9-4.5M3 16.5L12 21l9-4.5";
    case "braces":
      return "M8 4a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2m8-16a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2";
    default:
      return "M9 12.75l2.25 2.25L15 9.75M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z";
  }
}

export function renderBadgeOgCard(props: {
  meta: AchievementMeta | null;
  displayName: string;
  handle: string;
  awardedAt?: string;
  isSquare: boolean;
  stats: Array<{ label: string; value: string }>;
}) {
  const { meta, displayName, handle, awardedAt, isSquare, stats } = props;
  const accent1 = meta ? meta.colors[0] : "#22d3ee";
  const accent2 = meta ? meta.colors[1] : "#8b5cf6";

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: isSquare ? 68 : 54,
        color: "#ffffff",
        backgroundColor: "#07070b",
        backgroundImage: `radial-gradient(circle at 15% 10%, ${accent1}40, transparent 48%), radial-gradient(circle at 88% 88%, ${accent2}40, transparent 48%), linear-gradient(155deg, #111118 0%, #07070b 100%)`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="44" height="44" viewBox="0 0 512 512">
            <path fill="#ffffff" fillRule="evenodd" d={BRAND_MARK_PATH} />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: 4 }}>CONSINZO</span>
            <span style={{ fontSize: 12, letterSpacing: 2, color: "#a1a1aa" }}>
              VERIFIED ENGINEERING CREDENTIAL
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 20px",
            borderRadius: 999,
            border: `2px solid ${accent1}`,
            background: `${accent1}22`,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: 3,
            color: "#ffffff",
          }}
        >
          {meta ? `${meta.rarity.toUpperCase()} · ${meta.code}` : "VERIFIED RECORD"}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: isSquare ? "column" : "row",
          alignItems: "center",
          gap: isSquare ? 34 : 44,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: isSquare ? 280 : 230,
            height: isSquare ? 300 : 250,
            borderRadius: 44,
            background: `radial-gradient(circle, ${accent1}45 0%, ${accent2}18 55%, transparent 72%)`,
          }}
        >
          <svg width={isSquare ? "240" : "210"} height={isSquare ? "260" : "230"} viewBox="0 0 200 220">
            <defs>
              <linearGradient id="czHexGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={accent1} />
                <stop offset="100%" stopColor={accent2} />
              </linearGradient>
            </defs>
            <polygon
              points="100,8 188,58 188,162 100,212 12,162 12,58"
              fill="url(#czHexGrad)"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="3"
            />
            <polygon
              points="100,22 174,65 174,155 100,198 26,155 26,65"
              fill="#0b0b10"
              stroke={accent1}
              strokeOpacity="0.5"
              strokeWidth="2"
            />
            <g transform="translate(52, 62) scale(4)">
              <path
                d={iconPath(meta?.icon ?? "shield")}
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            alignItems: isSquare ? "center" : "flex-start",
            textAlign: isSquare ? "center" : "left",
          }}
        >
          <span style={{ fontSize: 17, letterSpacing: 3, color: accent1, fontWeight: 700 }}>
            {meta ? `${meta.track.toUpperCase()} TRACK` : "SMART CONTRACT PORTFOLIO"}
          </span>
          <div
            style={{
              display: "flex",
              marginTop: 10,
              fontSize: isSquare ? 52 : 50,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -1,
            }}
          >
            {meta ? meta.title : displayName}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontSize: isSquare ? 24 : 22,
              color: "#d4d4d8",
              lineHeight: 1.4,
              maxWidth: isSquare ? 880 : 760,
            }}
          >
            {meta
              ? meta.description
              : `Verified smart contract engineering & security auditing record for ${handle}.`}
          </div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 22, color: "#a1a1aa", fontWeight: 600 }}>
            {meta
              ? `Awarded to ${displayName.slice(0, 26)} (${handle})${
                  awardedAt
                    ? ` · ${new Date(awardedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}`
                    : ""
                }`
              : `${handle} · Build. Test. Break. Master.`}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 16 }}>
        {stats.map((s) => (
          <div
            key={s.label}
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: isSquare ? "20px 22px" : "16px 20px",
              borderRadius: 18,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "rgba(255,255,255,0.05)",
            }}
          >
            <span style={{ fontSize: isSquare ? 36 : 34, fontWeight: 700, color: "#ffffff" }}>
              {s.value}
            </span>
            <span style={{ marginTop: 4, fontSize: 13, letterSpacing: 2, color: "#a1a1aa" }}>
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
