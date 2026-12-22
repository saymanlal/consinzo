import type { Metadata } from "next";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Code2, ExternalLink, Shield } from "lucide-react";
import {
  CAPABILITY_STATUS_META,
  LANGUAGE_CLASSIFICATION_LABELS,
  LANGUAGE_REGISTRY,
  getCapabilitiesForLanguage,
  getLanguageById,
} from "@consinzo/ecosystem-registry";
import { Badge, Card } from "@consinzo/ui";
import { listPublishedChallenges } from "@/lib/challenges";
import { pageMetadata } from "@/lib/site";
import { getI18n } from "@/i18n/server";

export async function generateStaticParams() {
  return LANGUAGE_REGISTRY.map((l) => ({ id: l.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, id } = await params;
  const { t, locale } = await getI18n(rawLocale);
  const lang = getLanguageById(id);
  return pageMetadata({
    title: lang
      ? t("explore.meta.language.title", { name: lang.name })
      : t("explore.meta.language.fallbackTitle"),
    description: lang?.summary ?? t("explore.meta.language.fallbackDescription"),
    path: `/languages/${id}`,
    locale,
  });
}

export default async function LanguageDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const { t } = await getI18n(locale);
  const lang = getLanguageById(id);
  if (!lang) notFound();

  const classMeta = LANGUAGE_CLASSIFICATION_LABELS[lang.classification];
  const capabilities = getCapabilitiesForLanguage(lang.id);
  const matchingChallenges = listPublishedChallenges().filter(
    (c) => c.language.toLowerCase() === lang.name.toLowerCase() || c.language.toLowerCase() === lang.id
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
        <div>
          <Link
            href="/languages"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("explore.language.back")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Code2 className="h-5 w-5 text-blue-700" />
            <h1 className="text-2xl font-semibold text-zinc-950">{lang.name}</h1>
            <Badge tone="blue">{classMeta.label}</Badge>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-zinc-600">{lang.summary}</p>
        </div>
        <a
          href={lang.officialDocsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
        >
          {t("explore.language.officialDocs")}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            {t("explore.language.paradigm")}
          </div>
          <p className="text-xs text-zinc-800">{lang.paradigm}</p>
          <p className="text-xs text-zinc-500">{classMeta.description}</p>
        </Card>
        <Card className="p-4 space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            {t("explore.language.memory")}
          </div>
          <p className="text-xs leading-relaxed text-zinc-800">{lang.memoryAndStorageModel}</p>
        </Card>
        <Card className="p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
            <Shield className="h-3.5 w-3.5 text-blue-700" />
            {t("explore.language.security")}
          </div>
          <p className="text-xs leading-relaxed text-zinc-800">{lang.securityConsiderations}</p>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          {t("explore.language.matrixTitle", { count: capabilities.length })}
        </h2>
        {capabilities.length === 0 ? (
          <p className="text-xs text-zinc-500">
            {t("explore.language.tooling", { tools: lang.primaryTooling.join(" · ") })}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2 pr-4 font-medium">{t("common.label.ecosystem")}</th>
                  <th className="py-2 pr-4 font-medium">{t("explore.tech.framework")}</th>
                  <th className="py-2 pr-4 font-medium">{t("explore.tech.compiler")}</th>
                  <th className="py-2 pr-4 font-medium">{t("explore.tech.testing")}</th>
                  <th className="py-2 font-medium">{t("common.label.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-700">
                {capabilities.map((cap) => {
                  const meta = CAPABILITY_STATUS_META[cap.supportStatus];
                  return (
                    <tr key={cap.id}>
                      <td className="py-2.5 pr-4 font-medium">
                        <Link href={`/ecosystems/${cap.ecosystemId}`} className="text-blue-700 hover:underline">
                          {cap.ecosystemId}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4">{cap.framework}</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {cap.compiler} ({cap.compilerVersion})
                      </td>
                      <td className="py-2.5 pr-4">{cap.testingFramework}</td>
                      <td className="py-2.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {matchingChallenges.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-950">
              {t("explore.language.challengesTitle", {
                name: lang.name,
                count: matchingChallenges.length,
              })}
            </h2>
            <Link
              href={`/challenges?language=${encodeURIComponent(lang.name)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              {t("explore.language.openSolveDeck")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {matchingChallenges.slice(0, 9).map((c) => (
              <Link
                key={c.slug}
                href={`/challenges/${c.slug}`}
                className="rounded border border-zinc-200 bg-zinc-50 p-3 hover:border-blue-600"
              >
                <div className="text-xs font-semibold text-zinc-950">{c.title}</div>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {c.ecosystem} · {c.difficulty}
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
