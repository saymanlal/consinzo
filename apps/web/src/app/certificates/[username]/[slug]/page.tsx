import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import { CertificateActions } from "@/components/certificate-actions";
import { getCourseCertificate } from "@/lib/academy-progress";
import { findUserByUsername } from "@/lib/data-adapter";
import { absoluteUrl, pageMetadata } from "@/lib/site";
import "../../certificate.css";

export const dynamic = "force-dynamic";

type Params = Promise<{ username: string; slug: string }>;

async function load(params: Params) {
  const { username, slug } = await params;
  const user = await findUserByUsername(username);
  const cert = user ? await getCourseCertificate(user, slug) : null;
  return { username, slug, cert };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { username, slug, cert } = await load(params);
  return pageMetadata({
    title: cert ? `${cert.displayName}: ${cert.courseTitle} certificate` : "Certificate",
    description: cert
      ? `Verified certificate of completion for ${cert.courseTitle}, issued to ${cert.displayName}.`
      : "Verify a CONSINZO course certificate.",
    path: `/certificates/${username}/${slug}`,
  });
}

/**
 * A certificate and its proof on one page. The page is computed from the developer's
 * server-verified record each time it is opened, so the link itself is the verification:
 * if the course was not finished, no certificate is shown.
 */
export default async function CertificatePage({ params }: { params: Params }) {
  const { username, slug, cert } = await load(params);

  if (!cert) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-zinc-400" />
        <h1 className="mt-4 text-xl font-semibold text-zinc-950">No certificate found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          There is no verified certificate for this developer and course. A certificate appears
          here after every lesson of the course is completed (No Code track) or once all lessons
          and coding challenges pass.
        </p>
        <Link href="/academy" className="cz-mini cz-mini-solid mt-6">
          Browse courses
        </Link>
      </div>
    );
  }

  const path = `/certificates/${username}/${slug}`;
  const date = new Date(cert.completedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12">
      <div className="cz-cert-chrome mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-zinc-700">
          <BadgeCheck className="h-4 w-4 text-emerald-600" />
          <span>
            Verified by CONSINZO. This page is generated from the developer&apos;s recorded course
            work.
          </span>
        </div>
        <CertificateActions
          url={absoluteUrl(path)}
          imageUrl={`${path}/image`}
          fileName={`consinzo-${slug}-${username}.png`}
          title={`${cert.courseTitle} certificate`}
          text={`I completed ${cert.courseTitle} on CONSINZO.`}
        />
      </div>

      <article className="cz-cert" aria-label="Certificate of completion">
        <div className="cz-cert-inner">
          <header className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <svg width="30" height="30" viewBox="0 0 512 512" aria-hidden="true">
                <path d={BRAND_MARK_PATH} fill="currentColor" />
              </svg>
              <span className="text-lg font-bold tracking-[0.25em]">CONSINZO</span>
            </div>
            <span className="cz-cert-verified">
              <BadgeCheck className="h-4 w-4" />
              {cert.completionMode === "no_code" ? "Verified · No Code" : "Verified"}
            </span>
          </header>

          <p className="cz-cert-eyebrow">Certificate of completion</p>
          <p className="mt-5 text-sm text-zinc-600">This certifies that</p>
          <h1 className="cz-cert-name">{cert.displayName}</h1>
          <p className="mt-3 text-sm text-zinc-600">
            {cert.completionMode === "no_code"
              ? "has completed every module and lesson (No Code track) of"
              : "has completed every lesson and practice challenge of"}
          </p>
          <p className="cz-cert-course">{cert.courseTitle}</p>

          <dl className="cz-cert-meta">
            <div>
              <dt>Completed</dt>
              <dd>{date}</dd>
            </div>
            <div>
              <dt>Course work</dt>
              <dd>
                {cert.completionMode === "no_code"
                  ? cert.challenges > 0
                    ? `${cert.lessons} lessons · ${cert.challengesPassed}/${cert.challenges} coding (No Code) · ${cert.language}`
                    : `${cert.lessons} lessons · No Code · ${cert.language}`
                  : `${cert.lessons} lessons · ${cert.challenges} ${cert.challenges === 1 ? "challenge" : "challenges"} · ${cert.language}`}
              </dd>
            </div>
            <div>
              <dt>Certificate no.</dt>
              <dd className="font-mono">{cert.certificateId}</dd>
            </div>
            <div>
              <dt>Verify at</dt>
              <dd className="break-all font-mono">{absoluteUrl(path).replace(/^https?:\/\//, "")}</dd>
            </div>
          </dl>
        </div>
      </article>

      <p className="cz-cert-chrome mt-6 text-center text-xs text-zinc-500">
        Issued to{" "}
        <Link href={`/u/${cert.username}`} className="underline underline-offset-2">
          @{cert.username}
        </Link>
        . Challenge results are checked on the server; lesson completion is recorded by the
        learner&apos;s account.
      </p>
    </div>
  );
}
