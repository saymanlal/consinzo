import React from "react";
import { AvatarPresetSvg } from "@/components/avatar-svg";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import type { AchievementMeta } from "@/lib/achievements";
import { getAvatarPreset } from "@/lib/avatars";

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

export interface ProfileCardExtras {
  bio?: string;
  location?: string;
  avatarUrl?: string;
  followersCount?: number;
  followingCount?: number;
  reactionsTotal?: number;
  streakDays?: number;
  topBadges?: Array<{ title: string; rarity: string; color: string }>;
}

export function renderBadgeOgCard(props: {
  meta: AchievementMeta | null;
  displayName: string;
  handle: string;
  awardedAt?: string;
  isSquare: boolean;
  stats: Array<{ label: string; value: string }>;
  profile?: ProfileCardExtras;
}) {
  const { meta, displayName, handle, awardedAt, isSquare, stats, profile } = props;
  const preset = getAvatarPreset(profile?.avatarUrl);
  const accent1 = meta ? meta.colors[0] : (preset?.accent ?? "#22d3ee");
  const accent2 = meta ? meta.colors[1] : (preset?.secondary ?? "#8b5cf6");

  // Collectible Developer Profile Card mode (when meta is null)
  if (!meta) {
    const canEmbedRaster =
      !preset &&
      Boolean(profile?.avatarUrl) &&
      (/^data:image\/(png|jpeg);base64,/.test(profile!.avatarUrl!) ||
        /^https:\/\//.test(profile!.avatarUrl!));
    const avatarBoxSize = isSquare ? 170 : 156;
    const avatarInnerSize = isSquare ? 162 : 148;
    const initials = displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "CZ";
    const bioText = profile?.bio?.trim()
      ? profile.bio.trim().slice(0, 140)
      : "Smart contract engineer shipping verified Solidity & Rust execution proofs on CONSINZO.";
    const topBadges = (profile?.topBadges ?? []).slice(0, 3);
    const followersCount = profile?.followersCount ?? 0;
    const followingCount = profile?.followingCount ?? 0;
    const reactionsTotal = profile?.reactionsTotal ?? 0;

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: isSquare ? 58 : 48,
          color: "#ffffff",
          backgroundColor: "#06070c",
          backgroundImage: `radial-gradient(circle at 12% 14%, ${accent1}42, transparent 46%), radial-gradient(circle at 88% 82%, ${accent2}38, transparent 46%), linear-gradient(155deg, #10121b 0%, #06070c 100%)`,
        }}
      >
        {/* Top Brand + Collectible Card Chip */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="40" height="40" viewBox="0 0 512 512">
              <path fill="#ffffff" fillRule="evenodd" d={BRAND_MARK_PATH} />
            </svg>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: 4 }}>CONSINZO</span>
              <span style={{ fontSize: 11, letterSpacing: 2, color: "#9ca3af" }}>
                DEVELOPER IDENTITY CARD
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 18px",
              borderRadius: 999,
              border: `2px solid ${accent1}`,
              background: `${accent1}22`,
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: 2.5,
              color: "#ffffff",
            }}
          >
            VERIFIED PROFILE CARD
          </div>
        </div>

        {/* Hero Identity Card */}
        <div
          style={{
            display: "flex",
            flexDirection: isSquare ? "column" : "row",
            alignItems: isSquare ? "center" : "center",
            gap: isSquare ? 26 : 36,
            padding: isSquare ? "34px 30px" : "28px 34px",
            borderRadius: 28,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(15,17,26,0.84)",
          }}
        >
          {/* Avatar Tile: Presets render crisp vector artwork; uploaded photos render rounded raster */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: avatarBoxSize,
              height: avatarBoxSize,
              borderRadius: 34,
              border: `3px solid ${accent1}`,
              background: `linear-gradient(145deg, ${preset?.bg[0] ?? "#111827"} 0%, ${preset?.bg[1] ?? "#1e1b4b"} 100%)`,
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {preset ? (
              <AvatarPresetSvg
                preset={preset}
                uid="og-profile-av"
                width={avatarInnerSize}
                height={avatarInnerSize}
                forOg
              />
            ) : canEmbedRaster ? (
              <img
                src={profile!.avatarUrl!}
                alt={displayName}
                width={avatarInnerSize}
                height={avatarInnerSize}
                style={{ borderRadius: 30, objectFit: "cover" }}
              />
            ) : (
              <span
                style={{
                  fontSize: isSquare ? 58 : 54,
                  fontWeight: 800,
                  letterSpacing: 2,
                  color: "#ffffff",
                }}
              >
                {initials}
              </span>
            )}
          </div>

          {/* Identity Details */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              alignItems: isSquare ? "center" : "flex-start",
              textAlign: isSquare ? "center" : "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <span style={{ fontSize: isSquare ? 44 : 44, fontWeight: 800, letterSpacing: -1 }}>
                {displayName.slice(0, 26)}
              </span>
              {profile?.location ? (
                <span
                  style={{
                    fontSize: 15,
                    color: "#cbd5e1",
                    padding: "5px 12px",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.16)",
                    background: "rgba(255,255,255,0.06)",
                  }}
                >
                  {profile.location}
                </span>
              ) : null}
            </div>

            <span style={{ marginTop: 4, fontSize: 22, fontWeight: 700, color: accent1 }}>
              {handle}
            </span>

            <span
              style={{
                marginTop: 12,
                fontSize: isSquare ? 20 : 18,
                color: "#d4d4d8",
                lineHeight: 1.4,
                maxWidth: isSquare ? 820 : 760,
              }}
            >
              {bioText}
            </span>

            {/* Social Reach + Top Badges Row */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginTop: 16,
                flexWrap: "wrap",
                justifyContent: isSquare ? "center" : "flex-start",
              }}
            >
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#f4f4f5",
                }}
              >
                {followersCount} Followers · {followingCount} Following · {reactionsTotal} Reactions
              </span>

              {topBadges.map((b) => (
                <span
                  key={b.title}
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: `1px solid ${b.color}`,
                    background: `${b.color}22`,
                    color: "#ffffff",
                  }}
                >
                  {b.rarity.toUpperCase()} · {b.title}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom 4 Telemetry Cells */}
        <div style={{ display: "flex", gap: 16 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: isSquare ? "18px 20px" : "15px 18px",
                borderRadius: 18,
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(255,255,255,0.05)",
              }}
            >
              <span style={{ fontSize: isSquare ? 34 : 32, fontWeight: 700, color: "#ffffff" }}>
                {s.value}
              </span>
              <span style={{ marginTop: 4, fontSize: 12, letterSpacing: 2, color: "#a1a1aa" }}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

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
          {`${meta.rarity.toUpperCase()} · ${meta.code}`}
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
                d={iconPath(meta.icon ?? "shield")}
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
            {`${meta.track.toUpperCase()} TRACK`}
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
            {meta.title}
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
            {meta.description}
          </div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 22, color: "#a1a1aa", fontWeight: 600 }}>
            {`Awarded to ${displayName.slice(0, 26)} (${handle})${
              awardedAt
                ? ` · ${new Date(awardedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}`
                : ""
            }`}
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
