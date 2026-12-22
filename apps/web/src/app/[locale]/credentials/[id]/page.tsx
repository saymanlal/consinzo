import type { Metadata } from "next";
import Link from "@/i18n/link";
import { Award, BadgeCheck, ShieldAlert } from "lucide-react";
import { AchievementMedal, RARITY_PILL_STYLE } from "@/components/achievement-badge";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import { CertificateActions } from "@/components/certificate-actions";
import { CredentialOwnerCard } from "@/components/credential-owner-card";
import { getCertificateByCredentialId } from "@/lib/academy-progress";
import { getAchievementMeta } from "@/lib/achievements";
import { getSessionUser } from "@/lib/auth";
import { getCertificateTheme } from "@/lib/certificate-themes";
import {
  DIRECTOR_SIGNATURE_HEIGHT,
  DIRECTOR_SIGNATURE_WIDTH,
} from "@/lib/director-signature";
import { absoluteUrl, pageMetadata } from "@/lib/site";
import "../../certificates/certificate.css";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const cert = await getCertificateByCredentialId(id);
  return pageMetadata({
    title: cert ? `${cert.displayName}: ${cert.courseTitle}` : "Credential Verification",
    description: cert
      ? `Verified CONSINZO credential for ${cert.courseTitle}, earned by ${cert.displayName}.`
      : "Verify a CONSINZO developer credential.",
    path: `/credentials/${cert ? cert.certificateId : id}`,
  });
}

/**
 * Canonical credential verification page keyed by HMAC credential ID (`/credentials/CZ-...`).
 * Certificate artwork uses each course/ecosystem's dedicated theme & logo with the Executive Director
 * signature and omits URL/ID clutter inside the document; owner-only copy controls render below.
 */
export default async function CredentialPage({ params }: { params: Params }) {
  const { id } = await params;
  const [cert, session] = await Promise.all([
    getCertificateByCredentialId(id),
    getSessionUser(),
  ]);

  if (!cert) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-zinc-400" />
        <h1 className="mt-4 text-xl font-semibold text-zinc-950">Credential not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          No verified CONSINZO credential matches this ID, or the course requirements have not been
          completed yet.
        </p>
        <Link href="/academy" className="cz-mini cz-mini-solid mt-6">
          Browse courses
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(session && session.id === cert.userId);
  const path = `/credentials/${cert.certificateId}`;
  const canonicalUrl = absoluteUrl(path);
  const theme = getCertificateTheme(cert.courseSlug);
  const badgeMeta = getAchievementMeta(cert.badgeId);
  const date = new Date(cert.completedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const courseworkText =
    cert.completionMode === "no_code"
      ? cert.challenges > 0
        ? `${cert.lessons} lessons · ${cert.challengesPassed}/${cert.challenges} coding (No Code) · ${cert.language}`
        : `${cert.lessons} lessons · No Code · ${cert.language}`
      : `${cert.lessons} lessons · ${cert.challenges} ${cert.challenges === 1 ? "challenge" : "challenges"
      } · ${cert.language}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12 space-y-6">
      <div className="cz-cert-chrome flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-zinc-700">
          <BadgeCheck className="h-4 w-4 text-emerald-600" />
          <span>
            Verified CONSINZO credential issued to{" "}
            <Link href={`/u/${cert.username}`} className="font-medium underline underline-offset-2">
              {cert.displayName}
            </Link>
            .
          </span>
        </div>
        <CertificateActions
          url={canonicalUrl}
          imageUrl={`${path}/image`}
          fileName={`consinzo-${cert.courseSlug}-${cert.certificateId}.png`}
          title={`${cert.courseTitle} — CONSINZO Credential`}
          text={`I earned the ${cert.courseTitle} credential on CONSINZO.`}
          showCopyLink={isOwner}
        />
      </div>

      {/* Ecosystem & Language-Themed Certificate Artwork */}
      <article
        className="cz-cert rounded-xl shadow-lg"
        aria-label="Certificate of achievement"
        style={{
          background: theme.outerBg,
          borderColor: theme.innerBorderColor,
          padding: "clamp(12px, 2.2vw, 24px)",
        }}
      >
        <div
          style={{
            background: theme.cardGradient,
            border: `2.5px solid ${theme.borderColor}`,
            padding: "8px",
          }}
        >
          <div
            style={{
              border: `1px solid ${theme.innerBorderColor}`,
              padding: "clamp(22px, 5vw, 60px)",
              color: theme.textPrimary,
            }}
          >
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <svg width="28" height="28" viewBox="0 0 512 512" aria-hidden="true">
                    <path d={BRAND_MARK_PATH} fill={theme.textPrimary} />
                  </svg>
                  <span
                    className="text-base font-bold tracking-[0.26em] sm:text-lg"
                    style={{ color: theme.textPrimary }}
                  >
                    CONSINZO
                  </span>
                </div>

                <span
                  className="hidden sm:inline-block h-6 w-px"
                  style={{ background: theme.innerBorderColor }}
                />

                <div className="flex items-center gap-2">
                  <img
                    src={theme.logoDataUri}
                    alt={theme.trackLabel}
                    width={28}
                    height={28}
                    className="rounded-md"
                  />
                  <span
                    className="font-mono text-xs font-bold tracking-[0.2em]"
                    style={{ color: theme.accentColor }}
                  >
                    {theme.trackLabel}
                  </span>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em]"
                style={{
                  background: theme.sealBg,
                  border: `1.5px solid ${theme.sealBorder}`,
                  color: theme.sealText,
                }}
              >
                <BadgeCheck className="h-3.5 w-3.5" />
                {cert.completionMode === "no_code" ? "Verified · No Code" : "Verified Credential"}
              </span>
            </header>

            <p
              className="mt-10 font-mono text-[11px] font-bold uppercase tracking-[0.34em] sm:mt-14"
              style={{ color: theme.accentColor }}
            >
              Certificate of Achievement
            </p>
            <p className="mt-5 text-sm" style={{ color: theme.textSecondary }}>
              This certifies that
            </p>
            <h1
              className="mt-2 text-3xl font-bold leading-tight sm:text-5xl"
              style={{ color: theme.textPrimary }}
            >
              {cert.displayName}
            </h1>
            <p className="mt-3 text-sm" style={{ color: theme.textSecondary }}>
              {cert.completionMode === "no_code"
                ? "has completed every module and lesson (No Code track) of"
                : "has completed every lesson and server-verified coding challenge of"}
            </p>
            <p
              className="mt-2 text-xl font-semibold sm:text-3xl"
              style={{ color: theme.textPrimary }}
            >
              {cert.courseTitle}
            </p>

            <div
              className="mt-12 flex flex-wrap items-end justify-between gap-8 pt-6"
              style={{ borderTop: `1px solid ${theme.innerBorderColor}` }}
            >
              <div className="space-y-4">
                <div>
                  <div
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: theme.textMuted }}
                  >
                    Issued On
                  </div>
                  <div className="mt-1 text-sm font-medium" style={{ color: theme.textPrimary }}>
                    {date}
                  </div>
                </div>
                <div>
                  <div
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: theme.textMuted }}
                  >
                    Curriculum Completed
                  </div>
                  <div className="mt-1 text-xs font-mono" style={{ color: theme.textSecondary }}>
                    {courseworkText}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center text-center">
                <img
                  src={theme.signatureDataUri}
                  alt="Signature of Sayman Lal"
                  width={Math.round(DIRECTOR_SIGNATURE_WIDTH * 0.44)}
                  height={Math.round(DIRECTOR_SIGNATURE_HEIGHT * 0.44)}
                  className="mb-1 object-contain select-none"
                />
                <div className="h-px w-52" style={{ background: theme.borderColor }} />
                <div
                  className="mt-2 text-xs font-semibold tracking-wide"
                  style={{ color: theme.textPrimary }}
                >
                  Executive Director, Consinzo
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Owner-only Credential ID & URL copy card (hidden from non-owner viewers) */}
      {isOwner && (
        <CredentialOwnerCard credentialId={cert.certificateId} credentialUrl={canonicalUrl} />
      )}

      {/* Unique Credential Badge paired with this certificate */}
      <div className="cz-cert-chrome rounded-xl border border-zinc-200 bg-zinc-950 p-5 text-white flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] p-2">
            <AchievementMedal id={cert.badgeId} earned={true} size="sm" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <Award className="h-3.5 w-3.5 text-cyan-400" />
                Paired Profile Badge
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RARITY_PILL_STYLE[badgeMeta.rarity]
                  }`}
              >
                {badgeMeta.rarity}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">{badgeMeta.code}</span>
            </div>
            <h2 className="text-sm font-semibold text-white">{badgeMeta.title}</h2>
            <p className="text-xs text-zinc-400">{badgeMeta.description}</p>
          </div>
        </div>
        <Link
          href={`/u/${cert.username}?badge=${encodeURIComponent(cert.badgeId)}#badges-heading`}
          className="rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/15 shrink-0"
        >
          View in Profile Achievements →
        </Link>
      </div>
    </div>
  );
}

