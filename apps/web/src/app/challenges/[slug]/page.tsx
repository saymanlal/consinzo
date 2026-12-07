import type { Metadata } from "next";
import Link from "next/link";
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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const outcome = getChallengeBySlug(slug);
  if (outcome.status === "error") return { title: "Challenge not found", robots: { index: false } };
  const m = outcome.data.manifest;
  const tier = getDifficultyMeta(m.difficulty).label;
  const kind = m.is_security_mission ? "security mission" : "challenge";
  return {
    ...pageMetadata({
      title: `${m.title} (${m.language}, ${tier})`,
      description: `${tier} ${m.language} ${kind}: ${m.description}`.slice(0, 300),
      path: `/challenges/${m.slug}`,
    }),
    keywords: [...m.tags, m.language, getEcosystemById(m.ecosystem)?.name ?? m.ecosystem, tier],
  };
}

export default async function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const outcome = getChallengeBySlug(slug);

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
          title="Unable to load challenge data right now"
          message={outcome.message}
          recoverable={true}
        />
      );
    }
    return (
      <ChallengeErrorState
        code="CHALLENGE_INCOMPLETE"
        title="Challenge package is incomplete"
        message={outcome.message}
        recoverable={false}
      />
    );
  }

  const { manifest, readmeMarkdown, starterFiles, publicTests, hasHiddenTests } = outcome.data;
  const ecosystem = getEcosystemById(manifest.ecosystem);
  const related = getRelatedChallenges(manifest.id, 3);
  const { previous, next } = getAdjacentChallenges(manifest.slug);
  const tierRank = getDifficultyMeta(manifest.difficulty).rank;
  const estimatedTime = manifest.estimated_minutes
    ? `${manifest.estimated_minutes} min`
    : tierRank <= 2
      ? "15–30 min"
      : tierRank <= 4
        ? "30–60 min"
        : "1–2 hours";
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
          {manifest.is_security_mission && <Badge tone="red">Security mission</Badge>}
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
            <dt className="sr-only">Time</dt>
            <dd className="text-zinc-700">About {estimatedTime}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <dt className="sr-only">Points</dt>
            <dd className="text-zinc-700">Up to {manifest.scoring.max_points} points</dd>
          </div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-cyan-500" />
            <dt className="sr-only">Tests</dt>
            <dd className="text-zinc-700">
              {publicTests.length} test {publicTests.length === 1 ? "file" : "files"} you can run
            </dd>
          </div>
        </dl>
        <Link href={`/workspace/${manifest.slug}`} className="cz-cta mt-6">
          <Code2 className="h-4 w-4" />
          Start coding
          <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Read the task", text: "The brief below says exactly what to build." },
          { title: "Write your code", text: "Open the editor. A starter file is ready for you." },
          {
            title: "Run, then submit",
            text: "Run the tests as often as you like. Submit when they pass to earn points.",
          },
          {
            title: "Stuck? Hints and solution",
            text: "Hints are in the side panel. The solution opens when you pass, or with a credit you earn by solving any other challenge.",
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
            <h2 className="text-lg font-semibold text-zinc-950">Your task</h2>
            <Markdown source={readmeMarkdown} skipTitle className="mt-4" />
          </section>

          {(showObjectives || showMistakes) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {showObjectives && (
                <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                    <Sparkles className="h-4 w-4 text-violet-500" />
                    What you will learn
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
                    Watch out for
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
                For coders: files, tests and scoring
              </span>
              <ChevronDown className="h-4 w-4 text-zinc-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-6 border-t border-zinc-200 px-6 py-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Starter files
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
                        {sf.readOnly ? "read-only" : "you edit this"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 sm:col-span-2">
                  Tools and scoring
                </h3>
                {[
                  ["Compiler", `${manifest.toolchain.compiler} ${manifest.toolchain.version}`],
                  ["Runner", manifest.toolchain.runner],
                  ["Hidden tests", hasHiddenTests ? "Run on our servers when you submit" : "None"],
                  ["Correctness", `${manifest.scoring.weights.functional_correctness}% of score`],
                  ["Security", `${manifest.scoring.weights.security_invariants}% of score`],
                  [
                    manifest.ecosystem === "near" ? "Efficiency" : "Gas efficiency",
                    `${manifest.scoring.weights.efficiency}% of score`,
                  ],
                  ["Code quality", `${manifest.scoring.weights.code_quality}% of score`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-zinc-100 py-1.5">
                    <span className="text-zinc-500">{label}</span>
                    <span className="text-right font-mono text-zinc-900">{value}</span>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Public tests
                </h3>
                {publicTests.map((t) => (
                  <div key={t.path} className="mt-3">
                    <div className="mb-2 font-mono text-xs text-zinc-500">{t.path}</div>
                    <pre className="overflow-x-auto rounded-md border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs text-zinc-200">
                      {t.content}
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
              <h3 className="text-sm font-semibold text-zinc-950">Helpful reading</h3>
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
                Security mission
              </div>
              <p className="mt-1 text-amber-800">
                The tests check known attack cases. Passing them is practice, not a substitute
                for a professional audit.
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Related Challenges */}
      {related.length > 0 && (
        <section className="border-t border-zinc-200 pt-6">
          <h2 className="text-base font-semibold text-zinc-950">
            Try next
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
                  <span className="font-mono text-zinc-500">{rel.maxPoints} pts</span>
                </div>
                <div className="mt-2 text-sm font-semibold text-zinc-950">{rel.title}</div>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {getDifficultyMeta(rel.difficulty).label} · {rel.category}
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
              <span className="block text-[10px] uppercase text-zinc-400">Previous</span>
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
              <span className="block text-[10px] uppercase text-zinc-400">Next</span>
              <span className="font-medium text-zinc-900">{next.title}</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
          </Link>
        )}
      </nav>
    </div>
  );
}
