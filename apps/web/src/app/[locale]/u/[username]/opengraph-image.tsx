import { ImageResponse } from "next/og";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import { getAvatarPreset } from "@/lib/avatars";
import { getPublicDeveloperPortfolio } from "@/lib/data-adapter";
import { formatDeveloperHandle } from "@/lib/handle-extensions";

export const alt = "CONSINZO developer profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/** Social link-preview card for a public profile: avatar/photo, location, bio, and verified stats. */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await getPublicDeveloperPortfolio(username);
  const preset = getAvatarPreset(p?.avatarUrl);
  const hasDataPhoto = Boolean(p?.avatarUrl?.startsWith("data:image/"));
  const locationLabel = p ? [p.city, p.country].filter(Boolean).join(", ") : "";
  const initials = p
    ? p.displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("") || p.username.slice(0, 2).toUpperCase()
    : "CZ";

  const stats = p
    ? [
        { label: "VERIFIED POINTS", value: p.totalPoints.toLocaleString("en-US") },
        { label: "CHALLENGES", value: String(p.challengesCompleted) },
        { label: "SECURITY MISSIONS", value: String(p.securityMissionsCompleted) },
        { label: "BADGES", value: String(p.achievements.length) },
      ]
    : [];

  const accentA = preset ? preset.accent : "#8b5cf6";
  const accentB = preset ? preset.secondary : "#22d3ee";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 58,
          color: "#fff",
          backgroundColor: "#09090B",
          backgroundImage: `radial-gradient(circle at 12% 0%, ${accentA}55, transparent 45%), radial-gradient(circle at 95% 10%, ${accentB}45, transparent 42%)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="48" height="48" viewBox="0 0 512 512">
              <path fill="#fff" fillRule="evenodd" d={BRAND_MARK_PATH} />
            </svg>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 4 }}>
              CONSINZO
            </div>
          </div>
          {locationLabel ? (
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.06)",
                fontSize: 20,
                color: "#e4e4e7",
              }}
            >
              {locationLabel}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          {/* Avatar / Custom Photo */}
          {hasDataPhoto && p?.avatarUrl ? (
            <img
              src={p.avatarUrl}
              alt={p.displayName}
              width={136}
              height={136}
              style={{
                borderRadius: 32,
                objectFit: "cover",
                border: "2px solid rgba(255,255,255,0.28)",
              }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 136,
                height: 136,
                borderRadius: 32,
                border: "2px solid rgba(255,255,255,0.28)",
                background: `linear-gradient(135deg, ${accentA}, ${accentB})`,
                fontSize: 52,
                fontWeight: 800,
                color: "#09090b",
              }}
            >
              {initials}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: p ? 62 : 54, fontWeight: 700, lineHeight: 1.06 }}>
              {p ? p.displayName.slice(0, 26) : "Developer not found"}
            </div>
            {p ? (
              <div style={{ display: "flex", marginTop: 8, fontSize: 26, color: "#a1a1aa" }}>
                {formatDeveloperHandle(p.username, p.handleExtension)} · Smart-Contract Engineer
              </div>
            ) : null}
            {p?.bio ? (
              <div
                style={{
                  display: "flex",
                  marginTop: 12,
                  fontSize: 22,
                  color: "#d4d4d8",
                  lineHeight: 1.35,
                }}
              >
                {p.bio.slice(0, 115)}
                {p.bio.length > 115 ? "…" : ""}
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ display: "flex", gap: 18 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "18px 22px",
                borderRadius: 20,
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(255,255,255,0.05)",
              }}
            >
              <div style={{ display: "flex", fontSize: 42, fontWeight: 700 }}>{s.value}</div>
              <div style={{ display: "flex", marginTop: 4, fontSize: 15, letterSpacing: 2, color: "#a1a1aa" }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
