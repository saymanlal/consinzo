import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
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

export async function generateStaticParams() {
  return [
    ...ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
    ...DISCOVERY_ECOSYSTEM_REGISTRY.map((e) => ({ id: e.id })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const core = getEcosystemById(id);
  const disc = getDiscoveryEcosystemById(id);
  const name = core?.name ?? disc?.name ?? "Ecosystem";
  return pageMetadata({
    title: `${name} Explained: Language, Tools & Architecture`,
    description:
      (CHAIN_GUIDES[id] ? `${CHAIN_GUIDES[id].what} ` : "") +
      (core?.architectureNotes ??
      disc?.summary ??
        "Blockchain ecosystem architecture profile and verified runtime capabilities."),
    path: `/ecosystems/${id}`,
  });
}

export default async function EcosystemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
      question: "What is it?",
      answer: guide?.what ?? disc?.summary ?? core!.architectureNotes,
    },
    {
      icon: Languages,
      question: "What language do you write?",
      answer: guide?.language ?? `${languages}.`,
    },
    {
      icon: PlayCircle,
      question: "Can I run code for it here yet?",
      answer: core
        ? status.detail
        : "Not yet. This network is listed for reference, with a link to its official documentation.",
    },
    ...(guide
      ? [{ icon: Lightbulb, question: "Think of it as…", answer: guide.analogy }]
      : []),
  ];

  const technicalFacts = profile
    ? [
        { label: "Virtual machine", hint: "the engine that runs contract code", value: profile.vm },
        { label: "Account model", hint: "how ownership is recorded", value: profile.accountModel },
        { label: "Storage model", hint: "where contract data lives", value: profile.storageModel },
        {
          label: "Transaction model",
          hint: "what one transaction can do",
          value: profile.transactionModel,
        },
        {
          label: "Contract lifecycle",
          hint: "deploying and upgrading",
          value: profile.contractLifecycle,
        },
        {
          label: "Security model",
          hint: "what you must check yourself",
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
          All ecosystems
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
                  Reference only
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
              Start the {core!.shortName} course
            </Link>
          )}
          {challenges.length > 0 && (
            <Link href={`/challenges?ecosystem=${id}`} className="cz-mini cz-mini-ghost">
              <Terminal className="h-3.5 w-3.5" />
              {challenges.length} {challenges.length === 1 ? "challenge" : "challenges"}
            </Link>
          )}
          {officialSite && (
            <a href={officialSite} target="_blank" rel="noreferrer" className="cz-mini cz-mini-ghost">
              Official site
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <a href={docsUrl} target="_blank" rel="noreferrer" className="cz-mini cz-mini-ghost">
            Developer docs
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href="#technical" className="cz-xlink ml-1 text-xs font-medium">
            <Code2 className="h-3.5 w-3.5" />
            Jump to technical details
          </a>
        </div>
      </header>

      {/* ── plain-language layer ── */}
      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">In plain words</h2>
          <p className="cz-section-lead">
            Start here if you are new. No background needed.
          </p>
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
            <h2 className="cz-section-title">Where to go from here</h2>
            <p className="cz-section-lead">Three steps, in the order that works best.</p>
          </div>
          <ol className="grid gap-4 md:grid-cols-3">
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">1</span>
                <h3>Learn the basics</h3>
                <p>
                  The course explains {core.name} from zero, with short lessons and quizzes.
                </p>
                {courseHref && (
                  <Link href={courseHref} className="cz-xlink mt-auto text-xs font-semibold">
                    Open the course
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </Card>
            </li>
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">2</span>
                <h3>Write real code</h3>
                <p>
                  {challenges.length > 0
                    ? `Solve ${challenges.length === 1 ? "the challenge" : `any of the ${challenges.length} challenges`} in your browser. We test your code and tell you what failed.`
                    : "Coding challenges for this chain are not ready yet. Practise the same ideas on Ethereum in the meantime."}
                </p>
                <Link
                  href={challenges.length > 0 ? `/challenges?ecosystem=${id}` : "/challenges"}
                  className="cz-xlink mt-auto text-xs font-semibold"
                >
                  {challenges.length > 0 ? "Browse the challenges" : "Browse all challenges"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </li>
            <li>
              <Card className="cz-xstep">
                <span className="cz-xstep-num">3</span>
                <h3>Read the deeper notes</h3>
                <p>
                  {notes.length > 0
                    ? "Short notes on how this chain really works, each with its official source."
                    : "The Knowledge section has short notes on ideas every chain shares."}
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
                    Open Knowledge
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
                <Terminal className="h-4 w-4 text-violet-500" />
                Challenges you can solve today
              </h2>
              <p className="cz-section-lead">
                Each one is a small task. Write the code, press run, see the result.
              </p>
            </div>
            <Link
              href={`/challenges?ecosystem=${id}`}
              className="cz-xlink text-xs font-semibold"
            >
              See all {challenges.length}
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
            <Wrench className="h-4 w-4 text-violet-500" />
            Technical details
            <span>for people who already build</span>
          </span>
          <ChevronDown className="cz-xtech-chevron h-4 w-4" />
        </summary>

        <div className="space-y-6 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {core ? (
              <Badge tone={core.supportLevel >= 3 ? "green" : "neutral"}>
                Level {core.supportLevel}: {SUPPORT_LEVEL_LABELS[core.supportLevel].name}
              </Badge>
            ) : (
              <Badge tone={CAPABILITY_STATUS_META[disc!.supportStatus].tone}>
                {CAPABILITY_STATUS_META[disc!.supportStatus].label}
              </Badge>
            )}
            {core && (
              <span className="font-mono text-[11px] text-zinc-500">
                {core.shortName} · adapter {core.adapterId}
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
              Support level {core.supportLevel} means:{" "}
              {SUPPORT_LEVEL_LABELS[core.supportLevel].description}
            </p>
          )}

          {technicalFacts.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {technicalFacts.map((fact) => (
                <Card key={fact.label} className="space-y-1.5 p-4">
                  <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-500">
                    {fact.shield && <Shield className="h-3.5 w-3.5 text-violet-500" />}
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
                <h3 className="text-sm font-semibold text-zinc-950">Pinned toolchains</h3>
                <p className="text-xs text-zinc-600">
                  The exact tool versions this platform compiles and tests with.
                </p>
                <ul className="divide-y divide-zinc-100 text-xs">
                  {core.toolchains.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                      <span className="font-medium text-zinc-900">{t.name}</span>
                      <span className="font-mono text-zinc-600">
                        {t.pinnedVersion} · {t.language}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card className="space-y-3 p-5">
                <h3 className="text-sm font-semibold text-zinc-950">What runs on this platform</h3>
                <p className="text-xs text-zinc-600">
                  Hidden evaluation means your code is also checked against tests you cannot see.
                </p>
                <ul className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {(
                    [
                      ["Editor syntax", core.capabilities.editorSyntax],
                      ["Browser compile", core.capabilities.browserCompile],
                      ["Browser execution", core.capabilities.browserExecute],
                      ["Server compile", core.capabilities.localCliCompile],
                      ["Test execution", core.capabilities.localCliTest],
                      ["Hidden evaluation", core.capabilities.remoteHiddenEval],
                      ["Isolated contests", core.capabilities.competitionIsolated],
                    ] as Array<[string, boolean]>
                  ).map(([label, on]) => (
                    <li key={label} className="flex items-center gap-2 text-zinc-700">
                      <span className={`cz-xflag ${on ? "cz-xflag-on" : ""}`} aria-hidden />
                      {label}
                      <span className="sr-only">{on ? ": yes" : ": no"}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}

          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-violet-500" />
              <h3 className="text-sm font-semibold text-zinc-950">
                Language &amp; framework capability matrix ({capabilities.length})
              </h3>
            </div>
            {capabilities.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No verified compiler matrix entries published yet for this network.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500">
                      <th className="py-2 pr-4 font-medium">Language</th>
                      <th className="py-2 pr-4 font-medium">Framework</th>
                      <th className="py-2 pr-4 font-medium">Compiler</th>
                      <th className="py-2 pr-4 font-medium">Testing</th>
                      <th className="py-2 font-medium">Support status</th>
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
