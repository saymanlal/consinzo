"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ExternalLink, GitCompare, Search, XCircle } from "lucide-react";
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

interface Props {
  challengeCounts: Record<string, number>;
  guideSlugs: Record<string, string>;
}

export function EcosystemHub({ challengeCounts, guideSlugs }: Props) {
  const [query, setQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [compareA, setCompareA] = useState("ethereum-evm");
  const [compareB, setCompareB] = useState("solana");

  const filteredCore = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ECOSYSTEM_REGISTRY.filter((eco) => {
      if (languageFilter !== "all") {
        const caps = CAPABILITY_MATRIX.filter((c) => c.ecosystemId === eco.id);
        const matchesCap = caps.some((c) => c.languageId === languageFilter);
        const matchesPrimary = eco.primaryLanguages.some((l) => l.toLowerCase() === languageFilter);
        if (!matchesCap && !matchesPrimary) return false;
      }
      if (!q) return true;
      return (
        eco.name.toLowerCase().includes(q) ||
        eco.shortName.toLowerCase().includes(q) ||
        eco.architectureNotes.toLowerCase().includes(q) ||
        eco.primaryLanguages.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [query, languageFilter]);

  const filteredDiscovery = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DISCOVERY_ECOSYSTEM_REGISTRY.filter((eco) => {
      if (languageFilter !== "all" && !eco.primaryLanguages.includes(languageFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        eco.name.toLowerCase().includes(q) ||
        eco.family.toLowerCase().includes(q) ||
        eco.vm.toLowerCase().includes(q) ||
        eco.summary.toLowerCase().includes(q)
      );
    });
  }, [query, languageFilter]);

  const ecoA = ECOSYSTEM_REGISTRY.find((e) => e.id === compareA) ?? ECOSYSTEM_REGISTRY[0];
  const ecoB = ECOSYSTEM_REGISTRY.find((e) => e.id === compareB) ?? ECOSYSTEM_REGISTRY[1];
  const profileA = ecoA ? ECOSYSTEM_ARCHITECTURE_PROFILES[ecoA.id] : undefined;
  const profileB = ecoB ? ECOSYSTEM_ARCHITECTURE_PROFILES[ecoB.id] : undefined;

  return (
    <div className="mt-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ecosystems, VMs, or languages..."
            aria-label="Search ecosystems"
            className="h-9 w-full rounded border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Filter by programming language"
            className="h-9 rounded border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Languages ({LANGUAGE_REGISTRY.length})</option>
            {LANGUAGE_REGISTRY.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.name}
              </option>
            ))}
          </select>
          <Link
            href="/languages"
            className="inline-flex h-9 items-center gap-1.5 rounded border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
          >
            Language Directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Side-by-side architecture comparison */}
      {ecoA && ecoB && profileA && profileB && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-zinc-950">Architecture Comparison</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                aria-label="First ecosystem to compare"
                className="h-8 rounded border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-900"
              >
                {ECOSYSTEM_REGISTRY.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <span className="font-mono text-zinc-400">vs</span>
              <select
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                aria-label="Second ecosystem to compare"
                className="h-8 rounded border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-900"
              >
                {ECOSYSTEM_REGISTRY.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2 pr-4 font-medium w-40">Property</th>
                  <th className="py-2 pr-4 font-semibold text-zinc-950">{ecoA.name}</th>
                  <th className="py-2 font-semibold text-zinc-950">{ecoB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-700">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Virtual Machine</td>
                  <td className="py-2.5 pr-4">{profileA.vm}</td>
                  <td className="py-2.5">{profileB.vm}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Account Model</td>
                  <td className="py-2.5 pr-4">{profileA.accountModel}</td>
                  <td className="py-2.5">{profileB.accountModel}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Storage Model</td>
                  <td className="py-2.5 pr-4">{profileA.storageModel}</td>
                  <td className="py-2.5">{profileB.storageModel}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Security Model</td>
                  <td className="py-2.5 pr-4">{profileA.securityModel}</td>
                  <td className="py-2.5">{profileB.securityModel}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Languages</td>
                  <td className="py-2.5 pr-4 font-mono">{ecoA.primaryLanguages.join(", ")}</td>
                  <td className="py-2.5 font-mono">{ecoB.primaryLanguages.join(", ")}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-zinc-500">Support Level</td>
                  <td className="py-2.5 pr-4">
                    Level {ecoA.supportLevel}: {SUPPORT_LEVEL_LABELS[ecoA.supportLevel].name}
                  </td>
                  <td className="py-2.5">
                    Level {ecoB.supportLevel}: {SUPPORT_LEVEL_LABELS[ecoB.supportLevel].name}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Core Ecosystems */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-950">
            Core Execution & Curriculum Ecosystems ({filteredCore.length})
          </h2>
        </div>
        {filteredCore.length === 0 ? (
          <Card className="p-6 text-center text-xs text-zinc-500">
            No core ecosystems match your current filter.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredCore.map((eco) => {
              const level = SUPPORT_LEVEL_LABELS[eco.supportLevel];
              const count = challengeCounts[eco.id] ?? 0;
              const guideSlug = guideSlugs[eco.id];
              const caps = CAPABILITY_MATRIX.filter((c) => c.ecosystemId === eco.id);
              return (
                <Card key={eco.id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/ecosystems/${eco.id}`}
                          className="text-base font-semibold text-zinc-950 hover:text-blue-700"
                        >
                          {eco.name}
                        </Link>
                        <span className="font-mono text-xs text-zinc-400">({eco.shortName})</span>
                      </div>
                      <div className="mt-1 font-mono text-xs text-zinc-500">
                        Adapter: {eco.adapterId}
                      </div>
                    </div>
                    <Badge tone={eco.supportLevel >= 3 ? "green" : eco.supportLevel === 1 ? "blue" : "neutral"}>
                      Level {eco.supportLevel}: {level.name}
                    </Badge>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-600">{eco.architectureNotes}</p>

                  {caps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {caps.map((cap) => (
                        <Link
                          key={cap.id}
                          href={`/languages/${cap.languageId}`}
                          className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 hover:border-blue-600 hover:text-blue-700"
                        >
                          {cap.languageId} · {cap.framework} ({CAPABILITY_STATUS_META[cap.supportStatus].label})
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        ["Editor Syntax", eco.capabilities.editorSyntax],
                        ["Local Compile", eco.capabilities.localCliCompile],
                        ["Test Execution", eco.capabilities.localCliTest],
                        ["Hidden Eval", eco.capabilities.remoteHiddenEval],
                      ] as const
                    ).map(([label, enabled]) => (
                      <div
                        key={label}
                        className="flex items-center gap-1.5 rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1.5"
                      >
                        {enabled ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                        )}
                        <span className={enabled ? "text-zinc-900 font-medium" : "text-zinc-500"}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-zinc-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/ecosystems/${eco.id}`}
                      className="font-semibold text-zinc-900 hover:text-blue-700 inline-flex items-center gap-1"
                    >
                      Architecture Profile
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      {guideSlug && (
                        <Link
                          href={`/knowledge/${guideSlug}`}
                          className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950"
                        >
                          <BookOpen className="h-3 w-3" />
                          Guide
                        </Link>
                      )}
                      {count > 0 && (
                        <Link
                          href={`/challenges?ecosystem=${eco.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                        >
                          {count} Challenges
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                      <a
                        href={eco.officialDocsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900"
                      >
                        Docs
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Extended Discovery Registry */}
      <div>
        <div className="mb-3">
          <h2 className="text-base font-semibold text-zinc-950">
            Extended Network Discovery Registry ({filteredDiscovery.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Additional blockchain networks mapped with verified VM, language, and honest runtime status.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDiscovery.map((net) => {
            const statusMeta = CAPABILITY_STATUS_META[net.supportStatus];
            return (
              <Card key={net.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/ecosystems/${net.id}`}
                      className="text-sm font-semibold text-zinc-950 hover:text-blue-700"
                    >
                      {net.name}
                    </Link>
                    <div className="font-mono text-[11px] text-zinc-500">
                      {net.family} · {net.vm}
                    </div>
                  </div>
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">{net.summary}</p>
                <div className="flex items-center justify-between pt-1 text-[11px]">
                  <span className="font-mono text-zinc-500">
                    {net.primaryLanguages.join(", ")}
                  </span>
                  <a
                    href={net.officialDocsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-950"
                  >
                    Docs
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
