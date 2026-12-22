"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@/i18n/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Search,
  Terminal,
} from "lucide-react";
import { Badge, Card, Input } from "@consinzo/ui";
import type { KnowledgeEntry } from "@/lib/knowledge";
import { ecosystemLogoPath } from "@/lib/ecosystem-links";
import {
  ENTRY_TYPE_LABELS,
  KNOWLEDGE_TOPICS,
  ecosystemName,
  hasEcosystemLogo,
  knowledgeTopicOf,
  type KnowledgeTopicId,
} from "@/components/explore/knowledge-topics";
import { ReadingLevelSwitch, useReadingLevel } from "@/components/explore/reading-level";
import { useI18n } from "@/i18n/client";

const READ_STORAGE_KEY = "consinzo.knowledge.read.v1";
const BOOKMARK_STORAGE_KEY = "consinzo.knowledge.bookmarks.v1";

const selectClass =
  "h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2.5 text-sm text-zinc-800";

export function KnowledgeExplorer({ entries }: { entries: readonly KnowledgeEntry[] }) {
  const { t, tx, rich } = useI18n();
  const [level, setLevel] = useReadingLevel();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<"all" | KnowledgeTopicId>("all");
  const [ecosystem, setEcosystem] = useState("all");
  const [entryType, setEntryType] = useState("all");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [readSlugs, setReadSlugs] = useState<string[]>([]);
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem(READ_STORAGE_KEY) ?? "[]");
      const b = JSON.parse(localStorage.getItem(BOOKMARK_STORAGE_KEY) ?? "[]");
      if (Array.isArray(r)) setReadSlugs(r);
      if (Array.isArray(b)) setBookmarkedSlugs(b);
    } catch {
      // Ignore storage errors
    }
  }, []);

  function toggleBookmark(slug: string) {
    setBookmarkedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function markRead(slug: string) {
    setReadSlugs((prev) => {
      if (prev.includes(slug)) return prev;
      const next = [...prev, slug];
      try {
        localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  const ecosystems = useMemo(
    () => Array.from(new Set(entries.map((e) => e.ecosystemId))),
    [entries]
  );
  const entryTypes = useMemo(
    () => Array.from(new Set(entries.map((e) => e.entryType))),
    [entries]
  );
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      const id = knowledgeTopicOf(e);
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (onlyBookmarked && !bookmarkedSlugs.includes(e.slug)) return false;
      if (topic !== "all" && knowledgeTopicOf(e) !== topic) return false;
      if (ecosystem !== "all" && e.ecosystemId !== ecosystem) return false;
      if (entryType !== "all" && e.entryType !== entryType) return false;
      if (
        q &&
        !e.title.toLowerCase().includes(q) &&
        !e.summary.toLowerCase().includes(q) &&
        !(e.plainSummary ?? "").toLowerCase().includes(q) &&
        !e.ecosystemId.toLowerCase().includes(q) &&
        !ecosystemName(e.ecosystemId).toLowerCase().includes(q) &&
        !e.applicableVersion.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, query, topic, ecosystem, entryType, onlyBookmarked, bookmarkedSlugs]);

  const readCount = readSlugs.filter((s) => entries.some((e) => e.slug === s)).length;
  const readPct = entries.length > 0 ? Math.round((readCount / entries.length) * 100) : 0;
  const groups = KNOWLEDGE_TOPICS.map((item) => ({
    topic: item,
    items: filtered.filter((e) => knowledgeTopicOf(e) === item.id),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-8">
      {/* ── choose a topic ── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          className="cz-pick"
          aria-pressed={topic === "all"}
          onClick={() => setTopic("all")}
        >
          <span className="cz-xpick-count">
            {t("explore.explorer.noteCount", { count: entries.length })}
          </span>
          <span className="cz-xpick-title">{t("explore.explorer.everything")}</span>
          <span className="cz-xpick-lead">{t("explore.explorer.everythingLead")}</span>
        </button>
        {KNOWLEDGE_TOPICS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="cz-pick"
            aria-pressed={topic === item.id}
            onClick={() => setTopic(item.id)}
          >
            <span className="cz-xpick-count">
              {t("explore.explorer.noteCount", { count: topicCounts[item.id] ?? 0 })}
            </span>
            <span className="cz-xpick-title">{item.title}</span>
            <span className="cz-xpick-lead">{item.lead}</span>
          </button>
        ))}
      </div>

      {/* ── search and filters ── */}
      <div className="space-y-3">
        <div className="cz-xbar">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("explore.explorer.search.placeholder")}
              aria-label={t("explore.explorer.search.label")}
              className="pl-9"
            />
          </div>
          <select
            value={ecosystem}
            onChange={(e) => setEcosystem(e.target.value)}
            aria-label={t("explore.explorer.filter.blockchainLabel")}
            className={`${selectClass} sm:w-48`}
          >
            <option value="all">
              {t("explore.explorer.filter.anyBlockchain", { count: ecosystems.length })}
            </option>
            {ecosystems.map((eco) => (
              <option key={eco} value={eco}>
                {ecosystemName(eco)}
              </option>
            ))}
          </select>
          <select
            value={entryType}
            onChange={(e) => setEntryType(e.target.value)}
            aria-label={t("explore.explorer.filter.kindLabel")}
            className={`${selectClass} sm:w-44`}
          >
            <option value="all">{t("explore.explorer.filter.anyKind")}</option>
            {entryTypes.map((type) => (
              <option key={type} value={type}>
                {ENTRY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
          <ReadingLevelSwitch level={level} onChange={setLevel} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <span>
              {rich(
                "explore.explorer.progress",
                {
                  num: (c) => <span className="font-mono font-semibold text-zinc-950">{c}</span>,
                },
                { read: readCount, total: entries.length, saved: bookmarkedSlugs.length }
              )}
            </span>
            <span className="cz-xmeter" aria-hidden>
              <span style={{ width: `${readPct}%` }} />
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            aria-pressed={onlyBookmarked}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium ${
              onlyBookmarked
                ? "border-violet-600 text-violet-700"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={onlyBookmarked ? "currentColor" : "none"} />
            {t("explore.explorer.savedOnly")}
          </button>
        </div>
      </div>

      {/* ── notes ── */}
      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-zinc-600">
          {t("explore.explorer.empty")}
        </Card>
      ) : (
        groups.map(({ topic: group, items }) => (
          <section key={group.id} className="space-y-4">
            <div>
              <h2 className="cz-section-title">
                {group.title}
                <span className="font-mono text-xs font-normal text-zinc-500">{items.length}</span>
              </h2>
              <p className="cz-section-lead">{group.lead}</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {items.map((entry) => {
                const isBookmarked = bookmarkedSlugs.includes(entry.slug);
                const isRead = readSlugs.includes(entry.slug);
                const practice = entry.relatedChallengeSlugs.length;
                return (
                  <Card key={entry.slug} className="cz-ctile">
                    <span className="cz-ctile-rail" aria-hidden />
                    <div className="cz-pop flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {hasEcosystemLogo(entry.ecosystemId) && (
                          <span className="cz-xlogo cz-xlogo-sm" aria-hidden>
                            <img
                              src={ecosystemLogoPath(entry.ecosystemId)}
                              alt=""
                              width={18}
                              height={18}
                              loading="lazy"
                            />
                          </span>
                        )}
                        <span className="truncate text-xs font-medium text-zinc-700">
                          {ecosystemName(entry.ecosystemId)}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                          · {ENTRY_TYPE_LABELS[entry.entryType]}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {isRead && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("explore.explorer.card.read")}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleBookmark(entry.slug)}
                          aria-label={
                            isBookmarked
                              ? t("explore.explorer.card.unsave")
                              : t("explore.explorer.card.save")
                          }
                          aria-pressed={isBookmarked}
                          className={`cursor-pointer rounded p-1.5 ${
                            isBookmarked ? "text-violet-600" : "text-zinc-400 hover:text-zinc-700"
                          }`}
                        >
                          <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </div>

                    <Link
                      href={`/knowledge/${entry.slug}`}
                      onClick={() => markRead(entry.slug)}
                      className="cz-pop mt-3 block"
                    >
                      <h3 className="cz-ctile-title">{entry.title}</h3>
                    </Link>

                    {level === "simple" ? (
                      <div className="mt-2 space-y-3">
                        <p className="text-[13px] leading-relaxed text-zinc-700">
                          {entry.plainSummary ?? entry.summary}
                        </p>
                        {entry.analogy && (
                          <p className="cz-xsay">
                            <Lightbulb aria-hidden />
                            <span>{entry.analogy}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-2 space-y-3">
                        <p className="text-xs leading-relaxed text-zinc-700">{entry.summary}</p>
                        <dl className="cz-xfacts">
                          <div>
                            <dt>{t("explore.explorer.card.version")}</dt>
                            <dd className="font-mono">{entry.applicableVersion}</dd>
                          </div>
                          <div>
                            <dt>{t("explore.explorer.card.checked")}</dt>
                            <dd className="flex flex-wrap items-center gap-2 font-mono">
                              {entry.lastVerifiedAt}
                              <Badge tone={entry.reviewStatus === "verified" ? "green" : "amber"}>
                                {tx(
                                  `explore.reviewStatus.${entry.reviewStatus}`,
                                  undefined,
                                  entry.reviewStatus.replace("_", " ")
                                )}
                              </Badge>
                            </dd>
                          </div>
                        </dl>
                      </div>
                    )}

                    <div className="cz-ctile-foot cz-pop pt-4 text-xs font-medium">
                      <Link
                        href={`/knowledge/${entry.slug}`}
                        onClick={() => markRead(entry.slug)}
                        className="cz-mini cz-mini-solid"
                      >
                        {t("explore.explorer.card.readNote")}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {practice > 0 && (
                          <span className="inline-flex items-center gap-1 text-zinc-600">
                            <Terminal className="h-3 w-3" />
                            {t("explore.explorer.card.practice", { count: practice })}
                          </span>
                        )}
                        <a
                          href={entry.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="cz-xlink"
                        >
                          {t("explore.explorer.card.source")}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
