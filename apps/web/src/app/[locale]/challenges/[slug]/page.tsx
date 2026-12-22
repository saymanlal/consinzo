import type { Metadata } from "next";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Shield,
  Sparkles,
  TriangleAlert,
  Trophy,
} from "lucide-react";
import { getEcosystemById } from "@consinzo/ecosystem-registry";
import { getI18n } from "@/i18n/server";
import { getDifficultyMeta } from "@/lib/difficulty";
import { absoluteUrl, pageMetadata, SITE } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { Markdown, markdownHasSection } from "@/components/markdown";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { Badge, Card } from "@consinzo/ui";
import { ChallengeDetailActions } from "@/components/challenge-detail-actions";
import { ChallengeErrorState } from "@/components/challenge-error-state";
import { LanguageVariantSwitcher } from "@/components/language-variant-switcher";
import {
  getAdjacentChallenges,
  getChallengeBySlug,
  getPublishedChallenges,
  getRelatedChallenges,
} from "@/lib/challenges";

export const dynamicParams = true;

export function generateStaticParams() {
  return getPublishedChallenges().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const { t, tx, locale } = await getI18n(rawLocale);
  const outcome = getChallengeBySlug(slug, locale);
  if (outcome.status === "error") {
    return { title: t("challenges.meta.detail.notFound"), robots: { index: false } };
  }
  const m = outcome.data.manifest;
  const tierMeta = getDifficultyMeta(m.difficulty);
  const tier = tx(`common.difficulty.${tierMeta.id}`, undefined, tierMeta.label);
  return {
    ...pageMetadata({
      title: t("challenges.meta.detail.title", { title: m.title, language: m.language, tier }),
      description: t("challenges.meta.detail.description", {
        tier,
        language: m.language,
        kind: m.is_security_mission ? "security" : "challenge",
        description: m.description,
      }).slice(0, 300),
      path: `/challenges/${m.slug}`,
      locale,
    }),
    keywords: [...m.tags, m.language, getEcosystemById(m.ecosystem)?.name ?? m.ecosystem, tier],
  };
}

export default async function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const { t, tx } = await getI18n(locale);
  const tierLabel = (difficulty: string) => {
    const meta = getDifficultyMeta(difficulty);
    return tx(`common.difficulty.${meta.id}`, undefined, meta.label);
  };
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
          title={t("challenges.error.storage.title")}
          message={outcome.message}
          recoverable={true}
        />
      );
    }
    return (
      <ChallengeErrorState
        code="CHALLENGE_INCOMPLETE"
        title={t("challenges.error.incomplete.title")}
        message={outcome.message}
        recoverable={false}
      />
    );
  }

  const { manifest, readmeMarkdown, starterFiles, publicTests, hasHiddenTests } = outcome.data;
  const ecosystem = getEcosystemById(manifest.ecosystem);
  const related = getRelatedChallenges(manifest.id, 3, locale);
  const { previous, next } = getAdjacentChallenges(manifest.slug, locale);
  const tierRank = getDifficultyMeta(manifest.difficulty).rank;
  const estimatedTime = manifest.estimated_minutes
    ? t("challenges.detail.time.minutes", { count: manifest.estimated_minutes })
    : tierRank <= 2
      ? t("challenges.detail.time.short")
      : tierRank <= 4
        ? t("challenges.detail.time.medium")
        : t("challenges.detail.time.long");
  // Some briefs already list these; only add our own block when the brief does not.
  const showObjectives =
    manifest.learning_objectives.length > 0 &&
    !markdownHasSection(readmeMarkdown, "Learning Objectives");
  const showMistakes =
    manifest.common_mistakes.length > 0 && !markdownHasSection(readmeMarkdown, "Common Mistakes");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        "@id": absoluteUrl(`/challenges/${manifest.slug}#resource`),
        name: manifest.title,
        description: manifest.description,
        url: absoluteUrl(`/challenges/${manifest.slug}`),
        learningResourceType: manifest.is_security_mission
          ? "Security exercise"
          : "Programming exercise",
        educationalLevel: getDifficultyMeta(manifest.difficulty).label,
        programmingLanguage: manifest.language,
        teaches: manifest.tags,
        keywords: manifest.tags.join(", "),
        inLanguage: "en",
        isAccessibleForFree: true,
        version: manifest.version,
        provider: { "@type": "Organization", name: SITE.name, url: absoluteUrl("/") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Challenges", item: absoluteUrl("/challenges") },
          {
            "@type": "ListItem",
            position: 3,
            name: manifest.title,
            item: absoluteUrl(`/challenges/${manifest.slug}`),
          },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-6 space-y-8">
      <JsonLd data={jsonLd} />
      <header className="border-b border-zinc-200 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{ecosystem?.name ?? manifest.ecosystem}</Badge>
          <Badge tone="neutral">{manifest.language}</Badge>
          <DifficultyBadge difficulty={manifest.difficulty} />
          {manifest.is_security_mission && <Badge tone="red">{t("challenges.label.securityMission")}</Badge>}
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950">
          {manifest.title}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-zinc-600">
          {manifest.description}
        </p>
        <LanguageVariantSwitcher
          currentSlug={manifest.slug}
          variants={manifest.language_variants ?? []}
          className="mt-3"
        />
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-violet-500" />
            <dt className="sr-only">{t("challenges.detail.meta.time")}</dt>
            <dd className="text-zinc-700">{estimatedTime}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <dt className="sr-only">{t("common.label.points")}</dt>
            <dd className="text-zinc-700">
              {t("challenges.detail.meta.maxPoints", { count: manifest.scoring.max_points })}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-cyan-500" />
            <dt className="sr-only">{t("challenges.detail.meta.tests")}</dt>
            <dd className="text-zinc-700">
              {t("challenges.detail.meta.testFiles", { count: publicTests.length })}
            </dd>
          </div>
        </dl>
        <Link href={`/workspace/${manifest.slug}`} className="cz-cta mt-6">
          <Code2 className="h-4 w-4" />
          {t("challenges.detail.cta.startCoding")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: t("challenges.guide.read.title"),
            text: t("challenges.detail.steps.read.text"),
          },
          {
            title: t("challenges.guide.write.title"),
            text: t("challenges.detail.steps.write.text"),
          },
          {
            title: t("challenges.detail.steps.run.title"),
            text: t("challenges.detail.steps.run.text"),
          },
          {
            title: t("challenges.detail.steps.help.title"),
            text: t("challenges.detail.steps.help.text"),
          },
        ].map((step, i) => (
          <li
            key={step.title}
            className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 font-mono text-sm font-semibold text-white">
              {i + 1}
            </span>
            <span>
              <span className="block text-sm font-semibold text-zinc-950">{step.title}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-zinc-600">
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-zinc-950">{t("challenges.detail.task.title")}</h2>
            <Markdown source={readmeMarkdown} skipTitle className="mt-4" />
          </section>

          {(showObjectives || showMistakes) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {showObjectives && (
                <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                    <Sparkles className="h-4 w-4 text-violet-500" />
                    {t("challenges.detail.objectives.title")}
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-700">
                    {manifest.learning_objectives.map((obj) => (
                      <li key={obj} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        {obj}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {showMistakes && (
                <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                    <TriangleAlert className="h-4 w-4 text-amber-500" />
                    {t("challenges.detail.mistakes.title")}
                  </h2>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
                    {manifest.common_mistakes.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          <details className="group rounded-2xl border border-zinc-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-4 text-sm font-semibold text-zinc-950 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-zinc-500" />
                {t("challenges.detail.coders.title")}
              </span>
              <ChevronDown className="h-4 w-4 text-zinc-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-6 border-t border-zinc-200 px-6 py-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {t("challenges.detail.coders.starterFiles")}
                </h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {starterFiles.map((sf) => (
                    <div
                      key={sf.path}
                      className="flex items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-zinc-800">
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                        <span className="truncate">{sf.path}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-zinc-500">
                        {sf.readOnly
                          ? t("challenges.detail.coders.readOnly")
                          : t("challenges.detail.coders.editable")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 sm:col-span-2">
                  {t("challenges.detail.coders.tools")}
                </h3>
                {[
                  [
                    t("challenges.detail.coders.compiler"),
                    `${manifest.toolchain.compiler} ${manifest.toolchain.version}`,
                  ],
                  [t("challenges.detail.coders.runner"), manifest.toolchain.runner],
                  [
                    t("challenges.detail.coders.hiddenTests"),
                    hasHiddenTests
                      ? t("challenges.detail.coders.hiddenTestsOnSubmit")
                      : t("challenges.detail.coders.hiddenTestsNone"),
                  ],
                  [
                    t("challenges.detail.coders.correctness"),
                    t("challenges.detail.coders.scoreShare", {
                      percent: manifest.scoring.weights.functional_correctness,
                    }),
                  ],
                  [
                    t("challenges.detail.coders.security"),
                    t("challenges.detail.coders.scoreShare", {
                      percent: manifest.scoring.weights.security_invariants,
                    }),
                  ],
                  [
                    manifest.ecosystem === "near"
                      ? t("challenges.detail.coders.efficiency")
                      : t("challenges.detail.coders.gasEfficiency"),
                    t("challenges.detail.coders.scoreShare", {
                      percent: manifest.scoring.weights.efficiency,
                    }),
                  ],
                  [
                    t("challenges.detail.coders.codeQuality"),
                    t("challenges.detail.coders.scoreShare", {
                      percent: manifest.scoring.weights.code_quality,
                    }),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-zinc-100 py-1.5">
                    <span className="text-zinc-500">{label}</span>
                    <span className="text-right font-mono text-zinc-900">{value}</span>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {t("challenges.detail.coders.publicTests")}
                </h3>
                {publicTests.map((test) => (
                  <div key={test.path} className="mt-3">
                    <div className="mb-2 font-mono text-xs text-zinc-500">{test.path}</div>
                    <pre className="overflow-x-auto rounded-md border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs text-zinc-200">
                      {test.content}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </details>
        </div>

        <div className="space-y-4">
          <ChallengeDetailActions
            slug={manifest.slug}
            maxPoints={manifest.scoring.max_points}
            unlockPolicy={manifest.solution_unlock_policy}
            hints={manifest.hints}
          />

          {manifest.documentation_references.length > 0 && (
            <Card className="space-y-2 p-5 text-xs">
              <h3 className="text-sm font-semibold text-zinc-950">{t("challenges.detail.reading.title")}</h3>
              {manifest.documentation_references.map((ref) => (
                <a
                  key={ref.url}
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded border border-zinc-200 p-2 hover:bg-zinc-50"
                >
                  <div>
                    <div className="font-medium text-zinc-900">{ref.title}</div>
                    <div className="text-[11px] text-zinc-500">{ref.source}</div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                </a>
              ))}
            </Card>
          )}

          {manifest.is_security_mission && (
            <Card className="border-amber-200 bg-amber-50/50 p-5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                <Shield className="h-3.5 w-3.5" />
                {t("challenges.label.securityMission")}
              </div>
              <p className="mt-1 text-amber-800">
                {t("challenges.detail.security.note")}
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Related Challenges */}
      {related.length > 0 && (
        <section className="border-t border-zinc-200 pt-6">
          <h2 className="text-base font-semibold text-zinc-950">
            {t("challenges.detail.related.title")}
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                href={`/challenges/${rel.slug}`}
                className="rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-400 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <Badge tone="blue">{rel.ecosystem}</Badge>
                  <span className="font-mono text-zinc-500">
                    {t("challenges.detail.related.points", { points: rel.maxPoints })}
                  </span>
                </div>
                <div className="mt-2 text-sm font-semibold text-zinc-950">{rel.title}</div>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {tierLabel(rel.difficulty)} · {rel.category}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Previous / Next Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-xs">
        {previous ? (
          <Link
            href={`/challenges/${previous.slug}`}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 py-2 hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-zinc-500" />
            <span>
              <span className="block text-[10px] uppercase text-zinc-400">{t("common.action.previous")}</span>
              <span className="font-medium text-zinc-900">{previous.title}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/challenges/${next.slug}`}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-right hover:bg-zinc-50"
          >
            <span>
              <span className="block text-[10px] uppercase text-zinc-400">{t("common.action.next")}</span>
              <span className="font-medium text-zinc-900">{next.title}</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
          </Link>
        )}
      </nav>
    </div>
  );
}
