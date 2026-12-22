import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code2,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Languages,
  Lightbulb,
  PlayCircle,
  Shield,
  Terminal,
  Wrench,
} from "lucide-react";
import {
  CAPABILITY_STATUS_META,
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_ARCHITECTURE_PROFILES,
  ECOSYSTEM_REGISTRY,
  SUPPORT_LEVEL_LABELS,
  getCapabilitiesForEcosystem,
  getDiscoveryEcosystemById,
  getEcosystemById,
} from "@consinzo/ecosystem-registry";
import { Badge, Card } from "@consinzo/ui";
import { listPublishedChallenges } from "@/lib/challenges";
import { pageMetadata } from "@/lib/site";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { ECOSYSTEM_OFFICIAL_SITES, ecosystemLogoPath } from "@/lib/ecosystem-links";
import { CHAIN_GUIDES, academyCourseHref, chainStatus } from "@/components/explore/chain-guide";
import { getI18n } from "@/i18n/server";
import type { MessageKey } from "@/i18n/types";

export async function generateStaticParams() {
  return [
    ...ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
    ...DISCOVERY_ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, id } = await params;
  const { t, locale } = await getI18n(rawLocale);
  const core = getEcosystemById(id);
  const disc = getDiscoveryEcosystemById(id);
  const name = core?.name ?? disc?.name ?? t("common.label.ecosystem");
  return pageMetadata({
    title: t("explore.meta.ecosystem.title", { name }),
    description:
      (CHAIN_GUIDES[id] ? `${CHAIN_GUIDES[id].what} ` : "") +
      (core?.architectureNotes ??
      disc?.summary ??
        t("explore.meta.ecosystem.fallbackDescription")),
    path: `/ecosystems/${id}`,
    locale,
  });
}

export default async function EcosystemDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const { t, rich } = await getI18n(locale);
  const core = getEcosystemById(id);
  const disc = getDiscoveryEcosystemById(id);

  if (!core && !disc) notFound();

  const capabilities = getCapabilitiesForEcosystem(id);
  const profile = ECOSYSTEM_ARCHITECTURE_PROFILES[id];
  const challenges = listPublishedChallenges().filter((c) => c.ecosystem === id);
  const guide = CHAIN_GUIDES[id];
  const status = chainStatus(challenges.length);
  const courseHref = core ? academyCourseHref(id) : null;
  const notes = KNOWLEDGE_ENTRIES.filter((e) => e.ecosystemId === id);
  const name = core?.name ?? disc!.name;
  const languages = (core?.primaryLanguages ?? disc!.primaryLanguages).join(", ");
  const officialSite = core ? ECOSYSTEM_OFFICIAL_SITES[core.id] : undefined;
  const docsUrl = core?.officialDocsUrl ?? disc!.officialDocsUrl;
  const accent = { "--tier": guide?.color ?? "#8b5cf6" } as CSSProperties;

  const plainTiles = [
    {
      icon: HelpCircle,
      question: t("explore.ecosystem.plain.what"),
      answer: guide?.what ?? disc?.summary ?? core!.architectureNotes,
    },
    {
      icon: Languages,
      question: t("explore.ecosystem.plain.language"),
      answer: guide?.language ?? `${languages}.`,
    },
    {
      icon: PlayCircle,
      question: t("explore.ecosystem.plain.canRun"),
      answer: core
        ? status.detail
        : t("explore.ecosystem.plain.canRunReference"),
    },
    ...(guide
      ? [{ icon: Lightbulb, question: t("explore.ecosystem.plain.analogy"), answer: guide.analogy }]
      : []),
  ];

  const technicalFacts = profile
    ? [
        {
          label: t("explore.tech.vm"),
          hint: t("explore.ecosystem.tech.vmHint"),
          value: profile.vm,
        },
        {
          label: t("explore.tech.accountModel"),
          hint: t("explore.tech.accountModelHint"),
          value: profile.accountModel,
        },
        {
          label: t("explore.tech.storageModel"),
          hint: t("explore.ecosystem.tech.storageHint"),
          value: profile.storageModel,
        },
        {
          label: t("explore.ecosystem.tech.transactionModel"),
          hint: t("explore.ecosystem.tech.transactionHint"),
          value: profile.transactionModel,
        },
        {
          label: t("explore.ecosystem.tech.lifecycle"),
          hint: t("explore.ecosystem.tech.lifecycleHint"),
          value: profile.contractLifecycle,
        },
        {
          label: t("explore.tech.securityModel"),
          hint: t("explore.tech.securityModelHint"),
          value: profile.securityModel,
          shield: true,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 lg:px-6">
      <header className="cz-xhero" style={accent}>
        <Link
          href="/ecosystems"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("explore.ecosystem.back")}
        </Link>

        <div className="mt-4 flex flex-wrap items-start gap-4">
          {core && (
            <span className="cz-xlogo cz-xlogo-lg" aria-hidden>
              <img src={ecosystemLogoPath(core.id)} alt="" width={44} height={44} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="cz-page-title">{name}</h1>
              {core ? (
                <span className={`cz-xstatus ${status.live ? "cz-xstatus-live" : ""}`}>
                  <span className="cz-xstatus-dot" aria-hidden />
                  {status.label}
                </span>
              ) : (
                <span className="cz-xstatus">
                  <span className="cz-xstatus-dot" aria-hidden />
                  {t("explore.ecosystem.referenceOnly")}
                </span>
              )}
            </div>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600">
              {guide ? `${guide.tagline}. ${guide.goodFor}` : disc?.summary ?? core?.architectureNotes}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {courseHref && (
            <Link href={courseHref} className="cz-mini cz-mini-solid">
              <GraduationCap className="h-3.5 w-3.5" />
              {t("explore.ecosystem.startCourse", { name: core!.shortName })}
            </Link>
          )}
          {challenges.length > 0 && (
            <Link href={`/challenges?ecosystem=${id}`} className="cz-mini cz-mini-ghost">
              <Terminal className="h-3.5 w-3.5" />
              {t("common.unit.challenges", { count: challenges.length })}
            </Link>
          )}
          {officialSite && (
            <a href={officialSite} target="_blank" rel="noreferrer" className="cz-mini cz-mini-ghost">
              {t("explore.link.officialSite")}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <a href={docsUrl} target="_blank" rel="noreferrer" className="cz-mini cz-mini-ghost">
            {t("explore.ecosystem.developerDocs")}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href="#technical" className="cz-xlink ml-1 text-xs font-medium">
            <Code2 className="h-3.5 w-3.5" />
            {t("explore.ecosystem.jumpToTechnical")}
          </a>
        </div>
      </header>

      {/* ── plain-language layer ── */}
      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">{t("explore.inPlainWords")}</h2>
          <p className="cz-section-lead">{t("explore.ecosystem.plain.lead")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plainTiles.map((tile) => (
            <Card key={tile.question} className="cz-xqa" style={accent}>
              <span className="cz-xqa-icon" aria-hidden>
                <tile.icon />
              </span>
              <h3>{tile.question}</h3>
              <p>{tile.answer}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ── what to do next ── */}
      {core && (
        <section className="space-y-4">
          <div>
            <h2 className="cz-section-title">{t("explore.ecosystem.next.title")}</h2>
            <p className="cz-section-lead">{t("explore.ecosystem.next.lead")}</p>
          </div>
          <ol className="grid gap-4 md:grid-cols-3">
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">1</span>
                <h3>{t("explore.ecosystem.next.learnTitle")}</h3>
                <p>{t("explore.ecosystem.next.learnText", { name: core.name })}</p>
                {courseHref && (
                  <Link href={courseHref} className="cz-xlink mt-auto text-xs font-semibold">
                    {t("explore.ecosystem.next.openCourse")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </Card>
            </li>
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">2</span>
                <h3>{t("explore.ecosystem.next.codeTitle")}</h3>
                <p>
                  {challenges.length > 0
                    ? t("explore.ecosystem.next.codeText", { count: challenges.length })
                    : t("explore.ecosystem.next.codeTextEmpty")}
                </p>
                <Link
                  href={challenges.length > 0 ? `/challenges?ecosystem=${id}` : "/challenges"}
                  className="cz-xlink mt-auto text-xs font-semibold"
                >
                  {challenges.length > 0
                    ? t("explore.ecosystem.next.browseChallenges")
                    : t("explore.ecosystem.next.browseAllChallenges")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </li>
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">3</span>
                <h3>{t("explore.ecosystem.next.notesTitle")}</h3>
                <p>
                  {notes.length > 0
                    ? t("explore.ecosystem.next.notesText")
                    : t("explore.ecosystem.next.notesTextEmpty")}
                </p>
                {notes.length > 0 ? (
                  <div className="mt-auto flex flex-col gap-1.5">
                    {notes.slice(0, 3).map((n) => (
                      <Link
                        key={n.slug}
                        href={`/knowledge/${n.slug}`}
                        className="cz-xlink text-xs font-semibold"
                      >
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{n.title}</span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link href="/knowledge" className="cz-xlink mt-auto text-xs font-semibold">
                    {t("explore.ecosystem.next.openKnowledge")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </Card>
            </li>
          </ol>
        </section>
      )}

      {challenges.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="cz-section-title">
                <Terminal className="h-4 w-4 text-zinc-500" />
                {t("explore.ecosystem.challenges.title")}
              </h2>
              <p className="cz-section-lead">{t("explore.ecosystem.challenges.lead")}</p>
            </div>
            <Link
              href={`/challenges?ecosystem=${id}`}
              className="cz-xlink text-xs font-semibold"
            >
              {t("explore.ecosystem.challenges.seeAll", { count: challenges.length })}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {challenges.slice(0, 9).map((c) => (
              <Link key={c.slug} href={`/challenges/${c.slug}`} className="cz-xrow">
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-zinc-950">
                    {c.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-zinc-500">
                    {c.language} · {c.difficulty}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── technical layer ── */}
      <details id="technical" className="cz-xtech" open>
        <summary>
          <span className="cz-xtech-title">
            <Wrench className="h-4 w-4 text-zinc-500" />
            {rich("explore.ecosystem.tech.title", { hint: (c) => <span>{c}</span> })}
          </span>
          <ChevronDown className="cz-xtech-chevron h-4 w-4" />
        </summary>

        <div className="space-y-6 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {core ? (
              <Badge tone={core.supportLevel >= 3 ? "green" : "neutral"}>
                {t("explore.supportLevel.full", {
                  level: core.supportLevel,
                  name: SUPPORT_LEVEL_LABELS[core.supportLevel].name,
                })}
              </Badge>
            ) : (
              <Badge tone={CAPABILITY_STATUS_META[disc!.supportStatus].tone}>
                {CAPABILITY_STATUS_META[disc!.supportStatus].label}
              </Badge>
            )}
            {core && (
              <span className="font-mono text-[11px] text-zinc-500">
                {t("explore.ecosystem.tech.adapter", {
                  shortName: core.shortName,
                  adapterId: core.adapterId,
                })}
              </span>
            )}
            {disc && (
              <span className="font-mono text-[11px] text-zinc-500">
                {disc.family} · {disc.vm}
              </span>
            )}
          </div>
          <p className="max-w-3xl text-sm leading-relaxed text-zinc-700">
            {core?.architectureNotes ?? disc?.summary}
          </p>
          {core && (
            <p className="max-w-3xl text-xs leading-relaxed text-zinc-600">
              {t("explore.ecosystem.tech.supportMeans", {
                level: core.supportLevel,
                description: SUPPORT_LEVEL_LABELS[core.supportLevel].description,
              })}
            </p>
          )}

          {technicalFacts.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {technicalFacts.map((fact) => (
                <Card key={fact.label} className="space-y-1.5 p-4">
                  <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-500">
                    {fact.shield && <Shield className="h-3.5 w-3.5 text-zinc-500" />}
                    {fact.label}
                  </div>
                  <div className="text-[11px] text-zinc-500">{fact.hint}</div>
                  <p className="text-xs leading-relaxed text-zinc-800">{fact.value}</p>
                </Card>
              ))}
            </div>
          )}

          {core && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="space-y-3 p-5">
                <h3 className="text-sm font-semibold text-zinc-950">
                  {t("explore.ecosystem.tech.toolchainsTitle")}
                </h3>
                <p className="text-xs text-zinc-600">{t("explore.ecosystem.tech.toolchainsLead")}</p>
                <ul className="divide-y divide-zinc-100 text-xs">
                  {core.toolchains.map((tool) => (
                    <li key={tool.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                      <span className="font-medium text-zinc-900">{tool.name}</span>
                      <span className="font-mono text-zinc-600">
                        {tool.pinnedVersion} · {tool.language}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card className="space-y-3 p-5">
                <h3 className="text-sm font-semibold text-zinc-950">
                  {t("explore.ecosystem.tech.runsTitle")}
                </h3>
                <p className="text-xs text-zinc-600">{t("explore.ecosystem.tech.runsLead")}</p>
                <ul className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {(
                    [
                      ["explore.capability.editorSyntax", core.capabilities.editorSyntax],
                      ["explore.ecosystem.tech.browserCompile", core.capabilities.browserCompile],
                      ["explore.ecosystem.tech.browserExecution", core.capabilities.browserExecute],
                      ["explore.ecosystem.tech.serverCompile", core.capabilities.localCliCompile],
                      ["explore.capability.testExecution", core.capabilities.localCliTest],
                      ["explore.capability.hiddenEvaluation", core.capabilities.remoteHiddenEval],
                      ["explore.ecosystem.tech.isolatedContests", core.capabilities.competitionIsolated],
                    ] as Array<[MessageKey, boolean]>
                  ).map(([label, on]) => (
                    <li key={label} className="flex items-center gap-2 text-zinc-700">
                      <span className={`cz-xflag ${on ? "cz-xflag-on" : ""}`} aria-hidden />
                      {rich(
                        on ? "explore.ecosystem.tech.flagOn" : "explore.ecosystem.tech.flagOff",
                        { sr: (c) => <span className="sr-only">{c}</span> },
                        { label: t(label) }
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-zinc-500" />
              <h3 className="text-sm font-semibold text-zinc-950">
                {t("explore.ecosystem.tech.matrixTitle", { count: capabilities.length })}
              </h3>
            </div>
            {capabilities.length === 0 ? (
              <p className="text-xs text-zinc-500">{t("explore.ecosystem.tech.matrixEmpty")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500">
                      <th className="py-2 pr-4 font-medium">{t("common.label.language")}</th>
                      <th className="py-2 pr-4 font-medium">{t("explore.tech.framework")}</th>
                      <th className="py-2 pr-4 font-medium">{t("explore.tech.compiler")}</th>
                      <th className="py-2 pr-4 font-medium">{t("explore.tech.testing")}</th>
                      <th className="py-2 font-medium">{t("explore.ecosystem.tech.supportStatus")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-zinc-700">
                    {capabilities.map((cap) => {
                      const meta = CAPABILITY_STATUS_META[cap.supportStatus];
                      return (
                        <tr key={cap.id}>
                          <td className="py-2.5 pr-4 font-mono font-medium">
                            <Link
                              href={`/languages/${cap.languageId}`}
                              className="text-violet-700 hover:underline"
                            >
                              {cap.languageId}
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
        </div>
      </details>
    </div>
  );
}
