import type { Metadata } from "next";
import React from "react";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, pageMetadata, SITE } from "@/lib/site";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Layers,
  Lightbulb,
  Sparkles,
  Terminal,
} from "lucide-react";
import { Badge, Card } from "@consinzo/ui";
import { KNOWLEDGE_ENTRIES, getKnowledgeEntryBySlug } from "@/lib/knowledge";
import { listPublishedChallenges } from "@/lib/challenges";
import { ecosystemLogoPath } from "@/lib/ecosystem-links";
import {
  ENTRY_TYPE_LABELS,
  KNOWLEDGE_TOPICS,
  ecosystemName,
  hasEcosystemLogo,
  knowledgeTopicOf,
} from "@/components/explore/knowledge-topics";
import { getI18n } from "@/i18n/server";

/** Shows `backticked` words in a sentence as inline code. */
function withInlineCode(text: string): React.ReactNode[] {
  return text.split(/`([^`]+)`/g).map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="cz-xcode">
        {part}
      </code>
    ) : (
      part
    )
  );
}

export function generateStaticParams() {
  return KNOWLEDGE_ENTRIES.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const { t, locale } = await getI18n(rawLocale);
  const entry = getKnowledgeEntryBySlug(slug);
  if (!entry) return { title: t("explore.meta.note.notFound"), robots: { index: false } };
  return pageMetadata({
    title: entry.title,
    description: `${entry.plainSummary ? `${entry.plainSummary} ` : ""}${entry.summary}`.slice(0, 300),
    path: `/knowledge/${entry.slug}`,
    locale,
  });
}

export default async function KnowledgeDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const { t, tx, rich } = await getI18n(locale);
  const entry = getKnowledgeEntryBySlug(slug);
  if (!entry) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: entry.title,
        description: entry.summary,
        url: absoluteUrl(`/knowledge/${entry.slug}`),
        dateModified: entry.lastVerifiedAt,
        inLanguage: "en",
        isBasedOn: entry.sourceUrl,
        about: entry.applicableVersion,
        author: { "@type": "Organization", name: SITE.name, url: absoluteUrl("/") },
        publisher: { "@type": "Organization", name: SITE.name, url: absoluteUrl("/") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("explore.note.breadcrumbHome"), item: absoluteUrl("/") },
          {
            "@type": "ListItem",
            position: 2,
            name: t("shell.nav.knowledge"),
            item: absoluteUrl("/knowledge"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: entry.title,
            item: absoluteUrl(`/knowledge/${entry.slug}`),
          },
        ],
      },
    ],
  };

  const topic = KNOWLEDGE_TOPICS.find((item) => item.id === knowledgeTopicOf(entry))!;
  const challengeBySlug = new Map(listPublishedChallenges().map((c) => [c.slug, c]));
  const index = KNOWLEDGE_ENTRIES.findIndex((e) => e.slug === entry.slug);
  const previous = index > 0 ? KNOWLEDGE_ENTRIES[index - 1] : undefined;
  const next = index < KNOWLEDGE_ENTRIES.length - 1 ? KNOWLEDGE_ENTRIES[index + 1] : undefined;
  const hasLogo = hasEcosystemLogo(entry.ecosystemId);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 lg:px-6">
      <JsonLd data={jsonLd} />

      <header>
        <Link
          href="/knowledge"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("explore.note.back")}
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-zinc-600">
          {hasLogo ? (
            <Link href={`/ecosystems/${entry.ecosystemId}`} className="cz-xlink font-medium">
              <span className="cz-xlogo cz-xlogo-sm" aria-hidden>
                <img src={ecosystemLogoPath(entry.ecosystemId)} alt="" width={18} height={18} />
              </span>
              {ecosystemName(entry.ecosystemId)}
            </Link>
          ) : (
            <span className="font-medium">{ecosystemName(entry.ecosystemId)}</span>
          )}
          <span aria-hidden>·</span>
          <span>{topic.title}</span>
          <span aria-hidden>·</span>
          <span>{ENTRY_TYPE_LABELS[entry.entryType]}</span>
        </div>

        <h1 className="cz-page-title mt-3">{entry.title}</h1>
      </header>

      {/* ── plain-language layer ── */}
      <section className="cz-xsimple" aria-labelledby="plain-heading">
        <h2 id="plain-heading" className="cz-xsimple-label">
          <Sparkles className="h-3.5 w-3.5" />
          {t("explore.inPlainWords")}
        </h2>
        <p className="cz-xsimple-text">{entry.plainSummary ?? entry.summary}</p>
        {entry.analogy && (
          <p className="cz-xsay mt-3">
            <Lightbulb aria-hidden />
            <span>
              {rich("explore.thinkOfItAs", { b: (c) => <b>{c}</b> }, { analogy: entry.analogy })}
            </span>
          </p>
        )}
      </section>

      {/* ── technical layer ── */}
      <section className="space-y-5" aria-labelledby="technical-heading">
        <div>
          <h2 id="technical-heading" className="cz-section-title">
            <Layers className="h-4 w-4 text-zinc-500" />
            {t("explore.note.technicalTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-700">
            {withInlineCode(entry.summary)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <Badge tone={entry.reviewStatus === "verified" ? "green" : "amber"}>
              {tx(
                `explore.reviewStatus.${entry.reviewStatus}`,
                undefined,
                entry.reviewStatus.replace("_", " ")
              )}
            </Badge>
            <span className="font-mono text-zinc-500">
              {t("explore.note.appliesTo", {
                version: entry.applicableVersion,
                date: entry.lastVerifiedAt,
              })}
            </span>
            <a
              href={entry.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="cz-xlink font-medium"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t("explore.note.source", { source: entry.source })}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {entry.bodySections.map((section, i) => (
          <Card key={section.heading} className="cz-xsection">
            <span className="cz-xsection-num" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="text-base font-semibold text-zinc-950">{section.heading}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">
              {withInlineCode(section.content)}
            </p>
            {section.codeExample && (
              <pre className="mt-4 overflow-x-auto rounded-lg border border-zinc-800 bg-[#0D1117] p-4 font-mono text-xs leading-relaxed text-zinc-100">
                <code>{section.codeExample}</code>
              </pre>
            )}
          </Card>
        ))}
      </section>

      {entry.relatedChallengeSlugs.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="cz-section-title">
              <Terminal className="h-4 w-4 text-zinc-500" />
              {t("explore.note.tryTitle")}
            </h2>
            <p className="cz-section-lead">{t("explore.note.tryLead")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {entry.relatedChallengeSlugs.map((cSlug) => {
              const challenge = challengeBySlug.get(cSlug);
              return (
                <Link key={cSlug} href={`/workspace/${cSlug}`} className="cz-xrow">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-zinc-950">
                      {challenge?.title ?? cSlug}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-zinc-500">
                      {challenge ? `${challenge.language} · ${challenge.difficulty}` : cSlug}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <nav className="grid gap-3 border-t border-zinc-200 pt-6 sm:grid-cols-2" aria-label={t("explore.note.moreNotes")}>
        {previous ? (
          <Link href={`/knowledge/${previous.slug}`} className="cz-xrow">
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-zinc-500">{t("explore.note.previous")}</span>
              <span className="block truncate text-[13px] font-semibold text-zinc-950">
                {previous.title}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/knowledge/${next.slug}`} className="cz-xrow">
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-zinc-500">{t("explore.note.next")}</span>
              <span className="block truncate text-[13px] font-semibold text-zinc-950">
                {next.title}
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        )}
      </nav>
    </div>
  );
}
