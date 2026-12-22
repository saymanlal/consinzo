"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "@/i18n/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GitCompare,
  GraduationCap,
  Lightbulb,
  Search,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  CAPABILITY_MATRIX,
  CAPABILITY_STATUS_META,
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_ARCHITECTURE_PROFILES,
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
  SUPPORT_LEVEL_LABELS,
} from "@consinzo/ecosystem-registry";
import { Badge, Card } from "@consinzo/ui";
import { ECOSYSTEM_OFFICIAL_SITES, ecosystemLogoPath } from "@/lib/ecosystem-links";
import { CHAIN_GUIDES, academyCourseHref, chainStatus } from "@/components/explore/chain-guide";
import { ReadingLevelSwitch, useReadingLevel } from "@/components/explore/reading-level";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";

interface Props {
  challengeCounts: Record<string, number>;
  guideSlugs: Record<string, string>;
}

type StatusFilter = "all" | "live" | "lessons";

const selectClass =
  "h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2.5 text-sm text-zinc-800";

export function EcosystemHub({ challengeCounts, guideSlugs }: Props) {
  const { t, rich } = useI18n();
  const [level, setLevel] = useReadingLevel();
  const [query, setQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [compareA, setCompareA] = useState("ethereum-evm");
  const [compareB, setCompareB] = useState("solana");

  const liveCount = ECOSYSTEM_REGISTRY.filter((e) => (challengeCounts[e.id] ?? 0) > 0).length;

  const filteredCore = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ECOSYSTEM_REGISTRY.filter((eco) => {
      const live = (challengeCounts[eco.id] ?? 0) > 0;
      if (statusFilter === "live" && !live) return false;
      if (statusFilter === "lessons" && live) return false;
      if (languageFilter !== "all") {
        const caps = CAPABILITY_MATRIX.filter((c) => c.ecosystemId === eco.id);
        const matchesCap = caps.some((c) => c.languageId === languageFilter);
        const matchesPrimary = eco.primaryLanguages.some((l) => l.toLowerCase() === languageFilter);
        if (!matchesCap && !matchesPrimary) return false;
      }
      if (!q) return true;
      const guide = CHAIN_GUIDES[eco.id];
      return (
        eco.name.toLowerCase().includes(q) ||
        eco.shortName.toLowerCase().includes(q) ||
        eco.architectureNotes.toLowerCase().includes(q) ||
        eco.primaryLanguages.some((l) => l.toLowerCase().includes(q)) ||
        Boolean(guide && `${guide.tagline} ${guide.what} ${guide.goodFor}`.toLowerCase().includes(q))
      );
    });
  }, [query, languageFilter, statusFilter, challengeCounts]);

  const filteredDiscovery = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (statusFilter === "live") return [];
    return DISCOVERY_ECOSYSTEM_REGISTRY.filter((net) => {
      if (
        languageFilter !== "all" &&
        !net.primaryLanguages.some((l) => l.toLowerCase() === languageFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        net.name.toLowerCase().includes(q) ||
        net.family.toLowerCase().includes(q) ||
        net.vm.toLowerCase().includes(q) ||
        net.summary.toLowerCase().includes(q) ||
        net.primaryLanguages.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [query, languageFilter, statusFilter]);

  const ecoA = ECOSYSTEM_REGISTRY.find((e) => e.id === compareA);
  const ecoB = ECOSYSTEM_REGISTRY.find((e) => e.id === compareB);
  const profileA = ECOSYSTEM_ARCHITECTURE_PROFILES[compareA];
  const profileB = ECOSYSTEM_ARCHITECTURE_PROFILES[compareB];

  const compareRows: Array<{ label: string; hint: string; a: string; b: string; plain?: boolean }> =
    ecoA && ecoB
      ? [
          {
            label: t("explore.hub.compare.oneLine"),
            hint: t("explore.hub.compare.oneLineHint"),
            a: CHAIN_GUIDES[ecoA.id]?.tagline ?? ecoA.architectureNotes,
            b: CHAIN_GUIDES[ecoB.id]?.tagline ?? ecoB.architectureNotes,
            plain: true,
          },
          {
            label: t("explore.hub.card.youWrite"),
            hint: t("explore.hub.compare.youWriteHint"),
            a: ecoA.primaryLanguages.join(", "),
            b: ecoB.primaryLanguages.join(", "),
            plain: true,
          },
          {
            label: t("explore.hub.compare.codeHere"),
            hint: t("explore.hub.compare.codeHereHint"),
            a: chainStatus(challengeCounts[ecoA.id] ?? 0).label,
            b: chainStatus(challengeCounts[ecoB.id] ?? 0).label,
            plain: true,
          },
          {
            label: t("explore.hub.compare.usedFor"),
            hint: t("explore.hub.compare.usedForHint"),
            a: CHAIN_GUIDES[ecoA.id]?.goodFor ?? "—",
            b: CHAIN_GUIDES[ecoB.id]?.goodFor ?? "—",
            plain: true,
          },
          {
            label: t("explore.tech.vm"),
            hint: t("explore.hub.compare.vmHint"),
            a: profileA?.vm ?? "—",
            b: profileB?.vm ?? "—",
          },
          {
            label: t("explore.tech.accountModel"),
            hint: t("explore.tech.accountModelHint"),
            a: profileA?.accountModel ?? "—",
            b: profileB?.accountModel ?? "—",
          },
          {
            label: t("explore.tech.storageModel"),
            hint: t("explore.hub.compare.storageHint"),
            a: profileA?.storageModel ?? "—",
            b: profileB?.storageModel ?? "—",
          },
          {
            label: t("explore.tech.securityModel"),
            hint: t("explore.tech.securityModelHint"),
            a: profileA?.securityModel ?? "—",
            b: profileB?.securityModel ?? "—",
          },
          {
            label: t("explore.hub.compare.supportLevel"),
            hint: t("explore.hub.compare.supportLevelHint"),
            a: t("explore.supportLevel.full", {
              level: ecoA.supportLevel,
              name: SUPPORT_LEVEL_LABELS[ecoA.supportLevel].name,
            }),
            b: t("explore.supportLevel.full", {
              level: ecoB.supportLevel,
              name: SUPPORT_LEVEL_LABELS[ecoB.supportLevel].name,
            }),
          },
        ]
      : [];
  const visibleCompareRows = level === "simple" ? compareRows.filter((r) => r.plain) : compareRows;

  return (
    <div className="space-y-12">
      {/* ── find a chain ── */}
      <section className="space-y-5">
        <div className="cz-xbar">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("explore.hub.search.placeholder")}
              aria-label={t("explore.hub.search.label")}
              className="h-9 w-full rounded-md border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-600 focus:outline-none"
            />
          </div>
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label={t("explore.hub.filter.languageLabel")}
            className={`${selectClass} sm:w-52`}
          >
            <option value="all">
              {t("explore.hub.filter.anyLanguage", { count: LANGUAGE_REGISTRY.length })}
            </option>
            {LANGUAGE_REGISTRY.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.name}
              </option>
            ))}
          </select>
          <ReadingLevelSwitch level={level} onChange={setLevel} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="cz-seg" role="group" aria-label={t("explore.hub.filter.statusLabel")}>
            {(
              [
                ["all", t("explore.hub.filter.allChains", { count: ECOSYSTEM_REGISTRY.length })],
                ["live", t("explore.hub.filter.live", { count: liveCount })],
                [
                  "lessons",
                  t("explore.hub.filter.lessons", { count: ECOSYSTEM_REGISTRY.length - liveCount }),
                ],
              ] as Array<[StatusFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={statusFilter === key}
                onClick={() => setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <Link
            href="/languages"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline"
          >
            {t("explore.hub.compareLanguages")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <p className="text-xs text-zinc-600">
          {level === "simple"
            ? t("explore.hub.viewSimple")
            : t("explore.hub.viewTechnical")}
        </p>

        {filteredCore.length === 0 ? (
          <Card className="p-8 text-center text-sm text-zinc-600">
            {t("explore.hub.empty")}
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCore.map((eco) => {
              const guide = CHAIN_GUIDES[eco.id];
              const count = challengeCounts[eco.id] ?? 0;
              const status = chainStatus(count);
              const courseHref = academyCourseHref(eco.id);
              const guideSlug = guideSlugs[eco.id];
              const profile = ECOSYSTEM_ARCHITECTURE_PROFILES[eco.id];
              const caps = CAPABILITY_MATRIX.filter((c) => c.ecosystemId === eco.id);
              const style = { "--tier": guide?.color ?? "#8b5cf6" } as CSSProperties;

              return (
                <Card key={eco.id} className="cz-ctile cz-etile" style={style}>
                  <span className="cz-ctile-rail" aria-hidden />

                  <div className="cz-pop flex items-start gap-3">
                    <span className="cz-xlogo" aria-hidden>
                      <img src={ecosystemLogoPath(eco.id)} alt="" width={30} height={30} loading="lazy" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/ecosystems/${eco.id}`} className="block">
                        <h3 className="cz-ctile-title">{eco.name}</h3>
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        {guide?.tagline ?? eco.shortName}
                      </p>
                    </div>
                  </div>

                  <div className="cz-pop mt-3">
                    <span className={`cz-xstatus ${status.live ? "cz-xstatus-live" : ""}`}>
                      <span className="cz-xstatus-dot" aria-hidden />
                      {status.label}
                    </span>
                  </div>

                  {level === "simple" ? (
                    <div className="mt-3 space-y-3">
                      <p className="text-[13px] leading-relaxed text-zinc-700">
                        {guide?.what ?? eco.architectureNotes}
                      </p>
                      <dl className="cz-xfacts">
                        <div>
                          <dt>{t("explore.hub.card.youWrite")}</dt>
                          <dd>{eco.primaryLanguages.join(", ")}</dd>
                        </div>
                        {guide && (
                          <div>
                            <dt>{t("explore.hub.card.usedFor")}</dt>
                            <dd>{guide.goodFor}</dd>
                          </div>
                        )}
                      </dl>
                      {guide && (
                        <p className="cz-xsay">
                          <Lightbulb aria-hidden />
                          <span>
                            {rich(
                              "explore.thinkOfItAs",
                              { b: (c) => <b>{c}</b> },
                              { analogy: guide.analogy }
                            )}
                          </span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={eco.supportLevel >= 3 ? "green" : "neutral"}>
                          {t("explore.supportLevel.short", {
                            level: eco.supportLevel,
                            name: SUPPORT_LEVEL_LABELS[eco.supportLevel].name,
                          })}
                        </Badge>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {eco.shortName} · {eco.adapterId}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-700">{eco.architectureNotes}</p>
                      <dl className="cz-xfacts">
                        {profile && (
                          <div>
                            <dt>{t("explore.hub.card.vm")}</dt>
                            <dd>{profile.vm}</dd>
                          </div>
                        )}
                        <div>
                          <dt>{t("explore.hub.card.toolchain")}</dt>
                          <dd className="font-mono">
                            {eco.toolchains.map((tool) => `${tool.id} ${tool.pinnedVersion}`).join(" · ")}
                          </dd>
                        </div>
                      </dl>
                      {caps.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {caps.map((cap) => (
                            <Link
                              key={cap.id}
                              href={`/languages/${cap.languageId}`}
                              className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 hover:border-violet-500"
                            >
                              {cap.languageId} · {cap.framework} (
                              {CAPABILITY_STATUS_META[cap.supportStatus].label})
                            </Link>
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-zinc-600">
                        {(
                          [
                            ["explore.capability.editorSyntax", eco.capabilities.editorSyntax],
                            ["explore.hub.card.localCompile", eco.capabilities.localCliCompile],
                            ["explore.capability.testExecution", eco.capabilities.localCliTest],
                            ["explore.capability.hiddenEvaluation", eco.capabilities.remoteHiddenEval],
                          ] as Array<[MessageKey, boolean]>
                        ).map(([label, on]) => (
                          <span key={label} className="inline-flex items-center gap-1">
                            {on ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                            )}
                            {t(label)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="cz-ctile-foot cz-pop pt-4">
                    <div className="flex flex-wrap gap-2">
                      {status.live ? (
                        <Link href={`/challenges?ecosystem=${eco.id}`} className="cz-mini cz-mini-solid">
                          <Terminal className="h-3.5 w-3.5" />
                          {t("common.unit.challenges", { count })}
                        </Link>
                      ) : null}
                      {courseHref && (
                        <Link
                          href={courseHref}
                          className={`cz-mini ${status.live ? "cz-mini-ghost" : "cz-mini-solid"}`}
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          {t("explore.hub.card.course")}
                        </Link>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
                      <Link href={`/ecosystems/${eco.id}`} className="cz-xlink">
                        {t("explore.hub.card.details")}
                      </Link>
                      {guideSlug && (
                        <Link href={`/knowledge/${guideSlug}`} className="cz-xlink">
                          <BookOpen className="h-3 w-3" />
                          {t("explore.hub.card.note")}
                        </Link>
                      )}
                      <a
                        href={ECOSYSTEM_OFFICIAL_SITES[eco.id] ?? eco.officialDocsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="cz-xlink"
                      >
                        {t("explore.link.officialSite")}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {level === "technical" && (
                        <a
                          href={eco.officialDocsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="cz-xlink"
                        >
                          {t("explore.link.docs")}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* ── compare two ── */}
      <section className="space-y-4">
        <div>
          <h2 className="cz-section-title">
            <GitCompare className="h-4 w-4 text-zinc-500" />
            {t("explore.hub.compare.title")}
          </h2>
          <p className="cz-section-lead">
            {level === "simple"
              ? t("explore.hub.compare.leadSimple")
              : t("explore.hub.compare.leadTechnical")}
          </p>
        </div>

        <div className="cz-xcompare">
          <div className="cz-xcompare-head">
            <span className="hidden sm:block" />
            {(
              [
                [compareA, setCompareA, ecoA, t("explore.hub.compare.first")],
                [compareB, setCompareB, ecoB, t("explore.hub.compare.second")],
              ] as const
            ).map(([value, setter, eco, label]) => (
              <div key={label} className="flex min-w-0 items-center gap-2">
                {eco && (
                  <span className="cz-xlogo cz-xlogo-sm" aria-hidden>
                    <img src={ecosystemLogoPath(eco.id)} alt="" width={20} height={20} />
                  </span>
                )}
                <select
                  value={value}
                  onChange={(e) => setter(e.target.value)}
                  aria-label={label}
                  className={selectClass}
                >
                  {ECOSYSTEM_REGISTRY.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {visibleCompareRows.map((row) => (
            <div key={row.label} className="cz-xcompare-row">
              <div className="cz-xcompare-label">
                {row.label}
                <span>{row.hint}</span>
              </div>
              <p>{row.a}</p>
              <p>{row.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── more networks ── */}
      {filteredDiscovery.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="cz-section-title">{t("explore.hub.more.title")}</h2>
            <p className="cz-section-lead">
              {t("explore.hub.more.lead", { count: DISCOVERY_ECOSYSTEM_REGISTRY.length })}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDiscovery.map((net) => {
              const statusMeta = CAPABILITY_STATUS_META[net.supportStatus];
              return (
                <Card key={net.id} className="flex flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/ecosystems/${net.id}`}
                      className="text-sm font-semibold text-zinc-950 hover:text-violet-700"
                    >
                      {net.name}
                    </Link>
                    {level === "technical" && <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {level === "technical" ? `${net.family} · ${net.vm}` : net.family}
                  </p>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                    {net.summary}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px]">
                    <span className="truncate text-zinc-500">
                      {t("explore.hub.more.youWrite", { languages: net.primaryLanguages.join(", ") })}
                    </span>
                    <a
                      href={net.officialDocsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="cz-xlink shrink-0"
                    >
                      {t("explore.link.docs")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
