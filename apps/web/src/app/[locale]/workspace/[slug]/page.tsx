import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEcosystemById } from "@consinzo/ecosystem-registry";
import { ChallengeErrorState } from "@/components/challenge-error-state";
import { IdeWorkspace } from "@/components/ide-workspace";
import { getI18n } from "@/i18n/server";
import { getChallengeBySlug, getPublishedChallenges } from "@/lib/challenges";

export const dynamicParams = true;

export function generateStaticParams() {
  return getPublishedChallenges().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const { t } = await getI18n(locale);
  const outcome = getChallengeBySlug(slug, locale);
  const title =
    outcome.status === "ok"
      ? t("workspace.meta.titleWithChallenge", { title: outcome.data.manifest.title })
      : t("workspace.meta.title");
  // The IDE is an app surface; search engines should index the challenge page instead.
  return {
    title,
    robots: { index: false, follow: true },
    alternates: { canonical: `/challenges/${slug}` },
  };
}

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const { t } = await getI18n(locale);
  const outcome = getChallengeBySlug(slug, locale);

  if (outcome.status === "error") {
    if (
      outcome.kind === "not_found" ||
      outcome.kind === "invalid_slug" ||
      outcome.kind === "unpublished"
    ) {
      notFound();
    }
    if (outcome.kind === "storage_error") {
      return (
        <ChallengeErrorState
          code="STORAGE_UNAVAILABLE"
          title={t("workspace.pageError.storageTitle")}
          message={outcome.message}
          recoverable={true}
        />
      );
    }
    return (
      <ChallengeErrorState
        code="STARTER_UNAVAILABLE"
        title={t("workspace.pageError.starterTitle")}
        message={outcome.message}
        recoverable={false}
      />
    );
  }

  const eco = getEcosystemById(outcome.data.manifest.ecosystem);
  if (!eco || !eco.capabilities.localCliTest) {
    return (
      <ChallengeErrorState
        code="ECOSYSTEM_UNSUPPORTED"
        title={t("workspace.pageError.ecosystemTitle", {
          ecosystem: eco?.name ?? outcome.data.manifest.ecosystem,
        })}
        message={t("workspace.pageError.ecosystemMessage")}
        recoverable={false}
      />
    );
  }

  return <IdeWorkspace challenge={outcome.data} />;
}
