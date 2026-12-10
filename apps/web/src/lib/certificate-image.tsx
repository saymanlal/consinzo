import { ImageResponse } from "next/og";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import type { CourseCertificate } from "./academy-progress";
import { getCertificateTheme } from "./certificate-themes";
import {
  DIRECTOR_SIGNATURE_HEIGHT,
  DIRECTOR_SIGNATURE_WIDTH,
} from "./director-signature";

/**
 * Generates an executive, ecosystem/language-themed PNG certificate with zero credential URL
 * or ID clutter inside the artwork, plus the Executive Director, Consinzo signature.
 */
export function renderCertificatePng(cert: CourseCertificate): ImageResponse {
  const theme = getCertificateTheme(cert.courseSlug);
  const date = new Date(cert.completedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const courseworkLabel =
    cert.completionMode === "no_code"
      ? cert.challenges > 0
        ? `${cert.lessons} lessons · No Code Track (${cert.challengesPassed}/${cert.challenges} coding)`
        : `${cert.lessons} lessons · No Code Track`
      : `${cert.lessons} lessons · ${cert.challenges} ${cert.challenges === 1 ? "coding challenge" : "coding challenges"
      }`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: theme.outerBg,
          padding: 36,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: theme.cardGradient,
            border: `3px solid ${theme.borderColor}`,
            padding: 12,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              border: `1px solid ${theme.innerBorderColor}`,
              padding: "48px 68px",
            }}
          >
            {/* Header: Consinzo + Ecosystem Logo + Verified Seal */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <svg width="36" height="36" viewBox="0 0 512 512">
                    <path d={BRAND_MARK_PATH} fill={theme.textPrimary} />
                  </svg>
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      letterSpacing: 5,
                      color: theme.textPrimary,
                    }}
                  >
                    CONSINZO
                  </div>
                </div>
                <div
                  style={{
                    width: 1,
                    height: 28,
                    background: theme.innerBorderColor,
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <img
                    src={theme.logoDataUri}
                    alt={theme.trackLabel}
                    width={34}
                    height={34}
                    style={{ borderRadius: 8 }}
                  />
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      letterSpacing: 3,
                      color: theme.accentColor,
                    }}
                  >
                    {theme.trackLabel}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: theme.sealBg,
                  border: `1.5px solid ${theme.sealBorder}`,
                  color: theme.sealText,
                  borderRadius: 999,
                  padding: "8px 20px",
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: 2,
                }}
              >
                {cert.completionMode === "no_code" ? "VERIFIED · NO CODE" : "VERIFIED CREDENTIAL"}
              </div>
            </div>

            {/* Eyebrow & Recipient */}
            <div
              style={{
                marginTop: 52,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: 6,
                color: theme.accentColor,
              }}
            >
              CERTIFICATE OF ACHIEVEMENT
            </div>
            <div style={{ marginTop: 22, fontSize: 22, color: theme.textSecondary }}>
              This certifies that
            </div>
            <div
              style={{
                marginTop: 10,
                fontSize: 64,
                fontWeight: 700,
                color: theme.textPrimary,
                lineHeight: 1.08,
              }}
            >
              {cert.displayName}
            </div>
            <div style={{ marginTop: 18, fontSize: 22, color: theme.textSecondary }}>
              {cert.completionMode === "no_code"
                ? "has completed every module and lesson (No Code track) of"
                : "has completed every lesson and server-verified coding challenge of"}
            </div>
            <div
              style={{
                marginTop: 12,
                fontSize: 38,
                fontWeight: 700,
                color: theme.textPrimary,
              }}
            >
              {cert.courseTitle}
            </div>
            <div style={{ marginTop: 8, fontSize: 18, color: theme.textMuted }}>
              {courseworkLabel} · {cert.language}
            </div>

            {/* Footer: Date + Executive Director Signature */}
            <div
              style={{
                marginTop: "auto",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                borderTop: `1px solid ${theme.innerBorderColor}`,
                paddingTop: 28,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div
                  style={{
                    color: theme.textMuted,
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 3,
                  }}
                >
                  ISSUED ON
                </div>
                <div style={{ marginTop: 6, fontSize: 20, fontWeight: 600, color: theme.textPrimary }}>
                  {date}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <img
                  src={theme.signatureDataUri}
                  alt="Executive Director signature"
                  width={Math.round(DIRECTOR_SIGNATURE_WIDTH * 0.56)}
                  height={Math.round(DIRECTOR_SIGNATURE_HEIGHT * 0.56)}
                  style={{ objectFit: "contain", marginBottom: 4 }}
                />
                <div
                  style={{
                    width: 260,
                    height: 1.5,
                    background: theme.borderColor,
                  }}
                />
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 15,
                    fontWeight: 600,
                    letterSpacing: 1.2,
                    color: theme.textPrimary,
                  }}
                >
                  Executive Director, Consinzo
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1600, height: 1130 }
  );
}

