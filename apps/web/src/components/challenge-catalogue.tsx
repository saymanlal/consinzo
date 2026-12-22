"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@/i18n/link";
import { useRouter } from "@/i18n/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleDashed,
  Search,
  Shield,
  Shuffle,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { CHALLENGE_CATEGORIES } from "@consinzo/shared";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { Card, Input } from "@consinzo/ui";

import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/types";
import { DifficultyBadge } from "@/components/difficulty-badge";
import {
  SolveDeckLeftRail,
  SolveDeckRightRail,
  type KindFilter,
  type StatusFilter,
} from "@/components/solvedeck-sidebars";
import {
  DIFFICULTY_META,
  DIFFICULTY_TIERS,
  normalizeDifficulty,
  type DifficultyTier,
} from "@/lib/difficulty";

/** Only what a list row needs, so the page payload stays small with hundreds of challenges. */
export interface CatalogueItem {
  slug: string;
  title: string;
  description: string;
  ecosystem: string;
  language: string;
  difficulty: string;
  category: string;
  tags: string[];
  is_security_mission: boolean;
  max_points: number;
  estimated_minutes?: number;
  language_variants_count?: number;
}

/** Pure logic problems that need the language only, not any blockchain knowledge. */
export const PROBLEM_SOLVING_TAG = "problem-solving";
export function isProblemSolving(c: Pick<CatalogueItem, "tags">): boolean {
  return c.tags.includes(PROBLEM_SOLVING_TAG);
}

const PAGE_SIZES = [25, 50, 100] as const;

type SortKey = "number" | "title" | "difficulty" | "points";
type SortDir = "asc" | "desc";

const SORT_LABELS: Record<SortKey, MessageKey> = {
  number: "challenges.sort.number",
  title: "challenges.sort.title",
  difficulty: "challenges.sort.difficulty",
  points: "challenges.sort.points",
};

const SELECT =
  "h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-800 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

const ECOSYSTEM_ORDER = new Map<string, number>(ECOSYSTEM_REGISTRY.map((eco, i) => [eco.id, i]));

/**
 * The list's own order, which also gives every problem its number.
 */
export function ladderOrder(list: readonly CatalogueItem[], mixEcosystems: boolean): CatalogueItem[] {
  const out: CatalogueItem[] = [];
  for (const tier of DIFFICULTY_TIERS) {
    const inTier = list
      .filter((c) => normalizeDifficulty(c.difficulty) === tier)
      .sort((a, b) => a.title.localeCompare(b.title));

    const basics = inTier
      .filter(isProblemSolving)
      .sort(
        (a, b) =>
          (a.estimated_minutes ?? 0) - (b.estimated_minutes ?? 0) || a.title.localeCompare(b.title)
      );
    out.push(...basics);

    const rest = inTier.filter((c) => !isProblemSolving(c));
    if (!mixEcosystems) {
      out.push(...rest);
      continue;
    }
    const queues = new Map<string, CatalogueItem[]>();
    for (const c of rest) {
      const queue = queues.get(c.ecosystem);
      if (queue) queue.push(c);
      else queues.set(c.ecosystem, [c]);
    }
    const order = [...queues.keys()].sort(
      (a, b) =>
        (ECOSYSTEM_ORDER.get(a) ?? Number.MAX_SAFE_INTEGER) -
          (ECOSYSTEM_ORDER.get(b) ?? Number.MAX_SAFE_INTEGER) || a.localeCompare(b)
    );
    for (let round = 0; ; round += 1) {
      let took = false;
      for (const eco of order) {
        const item = queues.get(eco)![round];
        if (item) {
          out.push(item);
          took = true;
        }
      }
      if (!took) break;
    }
  }
  return out;
}

interface MeState {
  user?: { id: string; totalPoints?: number } | null;
  bookmarks?: string[];
  unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  streak?: { currentDays: number; longestDays: number };
}

export function ChallengeCatalogueClient({
  initialChallenges,
  serverDateIso = "2026-12-11",
}: {
  initialChallenges: CatalogueItem[];
  serverDateIso?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, tx } = useI18n();
  const [query, setQuery] = useState("");
  const [ecosystem, setEcosystem] = useState("all");
  const [difficulty, setDifficulty] = useState<"all" | DifficultyTier>("all");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("number");
  const [dir, setDir] = useState<SortDir>("asc");
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pageState, setPageState] = useState<{ sig: string | null; n: number }>({ sig: null, n: 1 });
  const [pageSize, setPageSize] = useState<number>(50);
  const [hydrated, setHydrated] = useState(false);

  // Read filters from the URL once, so links like /challenges?difficulty=hard work.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const diff = params.get("difficulty");
    if (params.get("q")) setQuery(params.get("q")!);
    if (params.get("ecosystem")) setEcosystem(params.get("ecosystem")!);
    if (diff && diff !== "all") setDifficulty(normalizeDifficulty(diff));
    if (params.get("category")) setCategory(params.get("category")!);
    if (params.get("language")) setLanguage(params.get("language")!);
    const k = params.get("kind");
    if (k === "problem-solving" || k === "engineering" || k === "security" || k === "multi-language") {
      setKind(k);
    }
    const st = params.get("status");
    if (st === "todo" || st === "attempted" || st === "solved" || st === "saved") setStatus(st);
    const so = params.get("sort");
    if (so === "title") setSort("title");
    else if (so === "difficulty" || so === "easiest") setSort("difficulty");
    else if (so === "hardest") {
      setSort("difficulty");
      setDir("desc");
    } else if (so === "points") {
      setSort("points");
      setDir("desc");
    }
    if (params.get("dir") === "desc") setDir("desc");
    const p = Number(params.get("page"));
    if (Number.isInteger(p) && p > 1) setPageState({ sig: null, n: p });
    setHydrated(true);
  }, []);

  const languages = useMemo(
    () => [...new Set(initialChallenges.map((c) => c.language))].sort(),
    [initialChallenges]
  );
  const usedEcosystems = useMemo(
    () => new Set(initialChallenges.map((c) => c.ecosystem)),
    [initialChallenges]
  );
  const ecosystemShort = useMemo(
    () => new Map<string, string>(ECOSYSTEM_REGISTRY.map((eco) => [eco.id, eco.name])),
    []
  );

  const orderedFull = useMemo(() => ladderOrder(initialChallenges, true), [initialChallenges]);
  const numberOf = useMemo(() => {
    const map = new Map<string, number>();
    orderedFull.forEach((c, i) => map.set(c.slug, i + 1));
    return map;
  }, [orderedFull]);

  const { data: meData } = useQuery<MeState>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });
  const signedIn = Boolean(meData?.user);

  const bookmarked = useMemo(() => new Set(meData?.bookmarks ?? []), [meData?.bookmarks]);
  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );
  const attemptedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => !u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );

  // Category chips with live total counts matching the top horizontal tag bar in LeetCode
  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of initialChallenges) {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    }
    return CHALLENGE_CATEGORIES.filter((cat) => (counts.get(cat.id) ?? 0) > 0)
      .map((cat) => ({ id: cat.id, label: cat.label, count: counts.get(cat.id) ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [initialChallenges]);

  const ecosystemMetrics = useMemo(() => {
    const counts = new Map<string, { total: number; solved: number }>();
    for (const c of initialChallenges) {
      const prev = counts.get(c.ecosystem) ?? { total: 0, solved: 0 };
      prev.total += 1;
      if (passedSlugs.has(c.slug)) prev.solved += 1;
      counts.set(c.ecosystem, prev);
    }
    return ECOSYSTEM_REGISTRY.filter((eco) => usedEcosystems.has(eco.id)).map((eco) => {
      const m = counts.get(eco.id) ?? { total: 0, solved: 0 };
      return { id: eco.id, name: eco.name, count: m.total, solvedCount: m.solved };
    });
  }, [initialChallenges, passedSlugs, usedEcosystems]);

  // Everything except the level filter, so each level chip can show how many it would match.
  const matchesOtherFilters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialChallenges.filter((c) => {
      if (ecosystem !== "all" && c.ecosystem !== ecosystem) return false;
      if (category !== "all" && c.category !== category) return false;
      if (language !== "all" && c.language !== language) return false;
      if (kind === "problem-solving" && !isProblemSolving(c)) return false;
      if (kind === "security" && !c.is_security_mission) return false;
      if (kind === "engineering" && (c.is_security_mission || isProblemSolving(c))) return false;
      if (kind === "multi-language" && !(c.language_variants_count && c.language_variants_count > 0)) {
        return false;
      }
      if (status === "solved" && !passedSlugs.has(c.slug)) return false;
      if (status === "attempted" && !attemptedSlugs.has(c.slug)) return false;
      if (status === "todo" && (passedSlugs.has(c.slug) || attemptedSlugs.has(c.slug))) return false;
      if (status === "saved" && !bookmarked.has(c.slug)) return false;
      if (q) {
        const number = numberOf.get(c.slug);
        if (
          String(number) !== q &&
          !c.slug.toLowerCase().includes(q) &&
          !c.title.toLowerCase().includes(q) &&
          !c.description.toLowerCase().includes(q) &&
          !c.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    initialChallenges,
    query,
    ecosystem,
    category,
    language,
    kind,
    status,
    passedSlugs,
    attemptedSlugs,
    bookmarked,
    numberOf,
  ]);

  const tierCounts = useMemo(() => {
    const counts = Object.fromEntries(DIFFICULTY_TIERS.map((t) => [t, 0])) as Record<
      DifficultyTier,
      number
    >;
    for (const c of matchesOtherFilters) counts[normalizeDifficulty(c.difficulty)] += 1;
    return counts;
  }, [matchesOtherFilters]);

  const filtered = useMemo(() => {
    const rank = (c: CatalogueItem) => DIFFICULTY_META[normalizeDifficulty(c.difficulty)].rank;
    const num = (c: CatalogueItem) => numberOf.get(c.slug) ?? 0;
    const list = matchesOtherFilters.filter(
      (c) => difficulty === "all" || normalizeDifficulty(c.difficulty) === difficulty
    );
    const sign = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sort === "title") return sign * a.title.localeCompare(b.title);
      if (sort === "difficulty") return sign * (rank(a) - rank(b)) || num(a) - num(b);
      if (sort === "points") return sign * (a.max_points - b.max_points) || num(a) - num(b);
      return sign * (num(a) - num(b));
    });
  }, [matchesOtherFilters, difficulty, sort, dir, numberOf]);

  const filterSig = [query, ecosystem, difficulty, category, language, kind, status, sort, dir, pageSize].join("|");
  useEffect(() => {
    if (hydrated && pageState.sig === null) setPageState((prev) => ({ sig: filterSig, n: prev.n }));
  }, [hydrated, pageState.sig, filterSig]);
  const page = pageState.sig === null || pageState.sig === filterSig ? pageState.n : 1;
  const setPage = (n: number) => setPageState({ sig: filterSig, n });

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  // Keep the URL in step with the filters so a filtered view can be shared or bookmarked.
  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (ecosystem !== "all") params.set("ecosystem", ecosystem);
    if (difficulty !== "all") params.set("difficulty", difficulty);
    if (category !== "all") params.set("category", category);
    if (language !== "all") params.set("language", language);
    if (kind !== "all") params.set("kind", kind);
    if (status !== "all") params.set("status", status);
    if (sort !== "number") params.set("sort", sort);
    if (dir !== "asc") params.set("dir", dir);
    if (currentPage > 1) params.set("page", String(currentPage));
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [hydrated, query, ecosystem, difficulty, category, language, kind, status, sort, dir, currentPage]);

  const visible = useMemo(
    () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize]
  );

  // Deterministic Daily Highlight Pick seeded cleanly from UTC date
  const dailyChallenge = useMemo(() => {
    if (orderedFull.length === 0) return undefined;
    const daySeed = Number(serverDateIso.replace(/-/g, "")) || 20261211;
    const picked = orderedFull[daySeed % orderedFull.length]!;
    return {
      slug: picked.slug,
      title: picked.title,
      difficulty: picked.difficulty,
      number: numberOf.get(picked.slug) ?? 1,
      ecosystem: picked.ecosystem,
      language: picked.language,
      max_points: picked.max_points,
    };
  }, [orderedFull, serverDateIso, numberOf]);

  const activeFilterCount =
    Number(Boolean(query.trim())) +
    Number(ecosystem !== "all") +
    Number(difficulty !== "all") +
    Number(category !== "all") +
    Number(language !== "all") +
    Number(kind !== "all") +
    Number(status !== "all");

  function clearFilters() {
    setQuery("");
    setEcosystem("all");
    setDifficulty("all");
    setCategory("all");
    setLanguage("all");
    setKind("all");
    setStatus("all");
  }

  function sortBy(key: SortKey) {
    if (sort === key) {
      setDir(dir === "asc" ? "desc" : "asc");
    } else {
      setSort(key);
      setDir(key === "points" ? "desc" : "asc");
    }
  }

  function pickRandom() {
    const pool = filtered.filter((c) => !passedSlugs.has(c.slug));
    const from = pool.length > 0 ? pool : filtered;
    if (from.length === 0) return;
    const choice = from[Math.floor(Math.random() * from.length)]!;
    router.push(`/challenges/${choice.slug}`);
  }

  async function toggleBookmark(slug: string) {
    const res = await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeSlug: slug }),
    });
    if (res.ok) {
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    } else if (res.status === 401) {
      router.push("/auth");
    }
  }

  const basicsCount = useMemo(
    () => initialChallenges.filter(isProblemSolving).length,
    [initialChallenges]
  );
  const securityCount = useMemo(
    () => initialChallenges.filter((c) => c.is_security_mission).length,
    [initialChallenges]
  );

  const TOPIC_PILLS: Array<{ id: KindFilter; label: string }> = [
    { id: "all", label: t("challenges.kind.all") },
    { id: "problem-solving", label: t("challenges.kind.basicsCount", { count: basicsCount }) },
    { id: "engineering", label: t("challenges.kind.engineering") },
    { id: "security", label: t("challenges.kind.securityCount", { count: securityCount }) },
    { id: "multi-language", label: t("challenges.kind.multiLanguage") },
  ];

  function SortHeader({ label, column, className }: { label: string; column: SortKey; className?: string }) {
    const active = sort === column;
    return (
      <th
        scope="col"
        aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
        className={className}
      >
        <button
          type="button"
          onClick={() => sortBy(column)}
          className="inline-flex cursor-pointer items-center gap-1 rounded font-semibold uppercase tracking-wider hover:text-zinc-900 dark:hover:text-white"
        >
          {label}
          {active ? (
            dir === "asc" ? (
              <ArrowUp className="h-3 w-3" aria-hidden />
            ) : (
              <ArrowDown className="h-3 w-3" aria-hidden />
            )
          ) : null}
        </button>
      </th>
    );
  }

  const visibleCategories = showAllTopics ? categoryStats : categoryStats.slice(0, 6);
  const firstShown = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastShown = Math.min(currentPage * pageSize, filtered.length);
  const dayOfMonth = Number(serverDateIso.split("-")[2] || 1);

  return (
    <div className="grid gap-5 lg:grid-cols-[216px_minmax(0,1fr)_272px] xl:grid-cols-[228px_minmax(0,1fr)_288px] items-start">
      {/* LEFT RAIL (Sticky on desktop, stacks below on narrow screens) */}
      <div className="order-2 lg:order-1 lg:sticky lg:top-20">
        <SolveDeckLeftRail
          kind={kind}
          status={status}
          signedIn={signedIn}
          solvedCount={passedSlugs.size}
          totalCount={initialChallenges.length}
          basicsCount={basicsCount}
          securityCount={securityCount}
          savedCount={bookmarked.size}
          currentStreakDays={meData?.streak?.currentDays ?? 0}
          totalPoints={meData?.user?.totalPoints ?? 0}
          onSelectView={(nextKind, nextStatus) => {
            setKind(nextKind);
            if (nextStatus !== undefined) setStatus(nextStatus);
          }}
        />
      </div>

      {/* CENTER WORKBENCH: Topic Counts -> Kind/Language Pills -> Toolbar -> Difficulty -> Problems Table */}
      <section aria-label={t("challenges.catalogue.aria")} className="order-1 min-w-0 space-y-4 lg:order-2">
        {/* Top Tag Count Bar (like LeetCode's Array 2281 · String 901 ... Expand) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          {visibleCategories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(active ? "all" : cat.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors ${
                  active
                    ? "bg-slate-900 font-semibold text-white dark:bg-cyan-500/20 dark:text-cyan-200"
                    : "text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                <span>{cat.label}</span>
                <span className="rounded-full bg-zinc-200/80 px-1.5 py-px font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                  {cat.count}
                </span>
              </button>
            );
          })}
          {categoryStats.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllTopics((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            >
              {showAllTopics ? (
                <>
                  {t("challenges.topics.collapse")} <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  {t("challenges.topics.expand")} <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>

        {/* Horizontal Pill Bar (All Topics, Basics, Smart Contracts, Security, plus Language quick chips) */}
        <div role="tablist" aria-label={t("challenges.kind.aria")} className="flex gap-2 overflow-x-auto pb-1">
          {TOPIC_PILLS.map((tab) => {
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKind(tab.id)}
                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          {languages.slice(0, 4).map((lang) => {
            const active = language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(active ? "all" : lang)}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-200"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>

        {/* Sleek Search, Sort, Filter Drawer & Live Progress Toolbar */}
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("challenges.search.placeholder")}
                aria-label={t("challenges.search.aria")}
                className="h-8 rounded-full pl-8 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => sortBy(sort)}
              title={t("challenges.sort.toggleDirection")}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span className="capitalize">{t(SORT_LABELS[sort])}</span>
            </button>

            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((o) => !o)}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? "border-slate-900 bg-slate-900 text-white dark:border-cyan-400/50 dark:bg-cyan-500/15 dark:text-cyan-200"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t("challenges.filters.title")}
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-white/20 px-1.5 font-mono text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="ml-auto flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                {t("challenges.progress.solvedCount", {
                  solved: passedSlugs.size,
                  total: initialChallenges.length,
                })}
              </span>
              <button
                type="button"
                onClick={pickRandom}
                disabled={filtered.length === 0}
                title={t("challenges.random.title")}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Expandable Detailed Filters (Status, Blockchain, Language, Difficulty) */}
          {(filtersOpen || activeFilterCount > 0) && (
            <div className="space-y-2.5 border-t border-zinc-200 pt-2.5 dark:border-zinc-800">
              <div className="grid gap-2 sm:grid-cols-4">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StatusFilter)}
                  aria-label={t("common.label.status")}
                  className={SELECT}
                >
                  <option value="all">{t("challenges.filters.statusAll")}</option>
                  <option value="todo">{t("challenges.status.todo")}</option>
                  <option value="attempted">{t("challenges.status.attempted")}</option>
                  <option value="solved">{t("challenges.status.solved")}</option>
                  <option value="saved">{t("challenges.status.saved")}</option>
                </select>

                <select
                  value={ecosystem}
                  onChange={(e) => setEcosystem(e.target.value)}
                  aria-label={t("challenges.filters.blockchain")}
                  className={SELECT}
                >
                  <option value="all">{t("challenges.filters.allBlockchains")}</option>
                  {ECOSYSTEM_REGISTRY.filter((eco) => usedEcosystems.has(eco.id)).map((eco) => (
                    <option key={eco.id} value={eco.id}>
                      {eco.name}
                    </option>
                  ))}
                </select>

                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label={t("common.label.language")}
                  className={SELECT}
                >
                  <option value="all">{t("challenges.filters.allLanguages")}</option>
                  {languages.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label={t("challenges.filters.topic")}
                  className={SELECT}
                >
                  <option value="all">{t("challenges.filters.allTopics")}</option>
                  {CHALLENGE_CATEGORIES.filter((cat) =>
                    categoryStats.some((s) => s.id === cat.id)
                  ).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div role="group" aria-label={t("common.label.difficulty")} className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={difficulty === "all"}
                  onClick={() => setDifficulty("all")}
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    difficulty === "all"
                      ? "border-slate-900 bg-slate-900 text-white dark:bg-white dark:text-zinc-950"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {t("challenges.filters.allCount", { count: matchesOtherFilters.length })}
                </button>
                {DIFFICULTY_TIERS.map((tier) => {
                  const meta = DIFFICULTY_META[tier];
                  const active = difficulty === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDifficulty(active ? "all" : tier)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? `${meta.light} ring-1 ring-slate-900`
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
                      {tx(`common.difficulty.${tier}`, undefined, meta.label)}
                      <span className="font-mono opacity-60">{tierCounts[tier]}</span>
                    </button>
                  );
                })}

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline dark:text-cyan-300"
                  >
                    <X className="h-3 w-3" />
                    {t("challenges.filters.reset")}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Centered Problems List */}
        {filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-white">
              {t("challenges.empty.title")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {t("challenges.empty.body")}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 cursor-pointer rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              {t("challenges.empty.clear")}
            </button>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-zinc-200 text-[11px] text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th scope="col" className="w-10 py-2.5 pl-4 pr-1 font-semibold uppercase">
                    <span className="sr-only">{t("common.label.status")}</span>
                  </th>
                  <SortHeader label="#" column="number" className="hidden w-12 px-2 py-2.5 sm:table-cell" />
                  <SortHeader label={t("challenges.table.title")} column="title" className="px-2 py-2.5" />
                  <th scope="col" className="hidden px-2 py-2.5 font-semibold uppercase tracking-wider xl:table-cell">
                    {t("challenges.table.chain")}
                  </th>
                  <th scope="col" className="hidden px-2 py-2.5 font-semibold uppercase tracking-wider md:table-cell">
                    {t("challenges.table.lang")}
                  </th>
                  <SortHeader label={t("common.label.difficulty")} column="difficulty" className="hidden px-2 py-2.5 sm:table-cell" />
                  <SortHeader label={t("challenges.table.points")} column="points" className="hidden px-2 py-2.5 text-right sm:table-cell" />
                  <th scope="col" className="w-24 py-2.5 pl-2 pr-4 text-right font-semibold uppercase">
                    <span className="sr-only">{t("challenges.table.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* Highlighted Daily Problem Row at top when on unfiltered page 1 */}
                {dailyChallenge && activeFilterCount === 0 && currentPage === 1 && (
                  <tr className="border-b border-zinc-200 bg-blue-50/50 dark:border-zinc-800 dark:bg-cyan-500/10">
                    <td className="py-2.5 pl-4 pr-1">
                      <CalendarDays className="h-4 w-4 text-blue-600 dark:text-cyan-300" aria-label={t("challenges.daily.aria")} />
                    </td>
                    <td className="hidden px-2 py-2.5 font-mono text-xs text-blue-700 dark:text-cyan-300 sm:table-cell">
                      {dailyChallenge.number}
                    </td>
                    <td className="w-full max-w-0 px-2 py-2.5">
                      <Link
                        href={`/challenges/${dailyChallenge.slug}`}
                        className="flex min-w-0 items-center gap-2 font-medium text-zinc-950 hover:text-blue-700 hover:underline dark:text-white dark:hover:text-cyan-300"
                      >
                        <span className="truncate">
                          <span className="font-mono text-xs font-normal text-blue-600 dark:text-cyan-300 sm:hidden">
                            {dailyChallenge.number}.{" "}
                          </span>
                          {dailyChallenge.title}
                        </span>
                        <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-800 dark:bg-cyan-400/20 dark:text-cyan-200">
                          {t("challenges.daily.badge")}
                        </span>
                      </Link>
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 text-xs text-zinc-600 dark:text-zinc-300 xl:table-cell">
                      {ecosystemShort.get(dailyChallenge.ecosystem) ?? dailyChallenge.ecosystem}
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 font-mono text-xs text-zinc-600 dark:text-zinc-300 md:table-cell">
                      {dailyChallenge.language}
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 sm:table-cell">
                      <DifficultyBadge difficulty={dailyChallenge.difficulty} />
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono text-xs text-zinc-700 dark:text-zinc-200 sm:table-cell">
                      {dailyChallenge.max_points}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2 pr-4 text-right">
                      <Link href={`/workspace/${dailyChallenge.slug}`} className="cz-mini cz-mini-solid">
                        {t("challenges.row.solve")}
                      </Link>
                    </td>
                  </tr>
                )}

                {visible.map((c) => {
                  const passed = passedSlugs.has(c.slug);
                  const attempted = !passed && attemptedSlugs.has(c.slug);
                  const saved = bookmarked.has(c.slug);
                  const basics = isProblemSolving(c);
                  return (
                    <tr
                      key={c.slug}
                      className="border-b border-zinc-100 bg-white even:bg-zinc-50 hover:bg-zinc-100/80 last:border-b-0 dark:border-zinc-800/80 dark:bg-zinc-900 dark:even:bg-zinc-950/50 dark:hover:bg-zinc-800/70"
                    >
                      <td className="py-2.5 pl-4 pr-1">
                        {passed ? (
                          <span title={t("challenges.status.solved")}>
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-500"
                              aria-label={t("challenges.status.solved")}
                            />
                          </span>
                        ) : attempted ? (
                          <span title={t("challenges.status.attempted")}>
                            <CircleDashed
                              className="h-4 w-4 text-amber-500"
                              aria-label={t("challenges.status.attempted")}
                            />
                          </span>
                        ) : (
                          <Circle
                            className="h-4 w-4 text-zinc-300 dark:text-zinc-700"
                            aria-label={t("challenges.status.notStarted")}
                          />
                        )}
                      </td>
                      <td className="hidden px-2 py-2.5 font-mono text-xs text-zinc-500 sm:table-cell">
                        {numberOf.get(c.slug)}
                      </td>
                      <td className="w-full max-w-0 px-2 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <Link
                            href={`/challenges/${c.slug}`}
                            title={c.description}
                            className="truncate font-medium text-zinc-900 hover:text-blue-700 hover:underline dark:text-zinc-100 dark:hover:text-cyan-300"
                          >
                            <span className="font-mono text-xs font-normal text-zinc-500 sm:hidden">
                              {numberOf.get(c.slug)}.{" "}
                            </span>
                            {c.title}
                          </Link>
                          {c.is_security_mission && (
                            <span title={t("challenges.label.securityMission")} className="shrink-0">
                              <Shield
                                className="h-3.5 w-3.5 text-rose-500"
                                aria-label={t("challenges.label.securityMission")}
                              />
                            </span>
                          )}
                          {basics && (
                            <span className="hidden shrink-0 rounded border border-zinc-300 px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-zinc-600 dark:border-zinc-700 dark:text-zinc-400 sm:inline">
                              {t("challenges.row.basics")}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex min-w-0 items-center gap-2 md:hidden">
                          <span className="sm:hidden">
                            <DifficultyBadge difficulty={c.difficulty} />
                          </span>
                          <span className="truncate font-mono text-[11px] text-zinc-500">
                            {ecosystemShort.get(c.ecosystem) ?? c.ecosystem} · {c.language}
                          </span>
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap px-2 py-2.5 text-xs text-zinc-600 dark:text-zinc-400 xl:table-cell">
                        {ecosystemShort.get(c.ecosystem) ?? c.ecosystem}
                      </td>
                      <td className="hidden whitespace-nowrap px-2 py-2.5 font-mono text-xs text-zinc-600 dark:text-zinc-400 md:table-cell">
                        {c.language}
                      </td>
                      <td className="hidden whitespace-nowrap px-2 py-2.5 sm:table-cell">
                        <DifficultyBadge difficulty={c.difficulty} />
                      </td>
                      <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono text-xs text-zinc-600 dark:text-zinc-300 sm:table-cell">
                        {c.max_points}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-2 pr-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(c.slug)}
                            title={saved ? t("challenges.bookmark.removeTitle") : t("challenges.bookmark.saveTitle")}
                            aria-label={
                              saved
                                ? t("challenges.bookmark.removeAria", { title: c.title })
                                : t("challenges.bookmark.addAria", { title: c.title })
                            }
                            aria-pressed={saved}
                            className="cursor-pointer rounded p-1 text-zinc-400 hover:text-violet-500"
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-violet-500 text-violet-500" : ""}`} />
                          </button>
                          <Link href={`/workspace/${c.slug}`} className="cz-mini cz-mini-solid">
                            {passed ? t("challenges.row.again") : t("challenges.row.solve")}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filtered.length > 0 && (
          <nav
            aria-label={t("challenges.pagination.aria")}
            className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="cz-page-size">{t("challenges.pagination.perPage")}</label>
              <select
                id="cz-page-size"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className={SELECT}
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span>
                {t("challenges.pagination.range", {
                  first: firstShown,
                  last: lastShown,
                  total: filtered.length,
                })}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label={t("challenges.pagination.previous")}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: pageCount }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pageCount || Math.abs(n - currentPage) <= 1)
                .map((n, i, shown) => (
                  <React.Fragment key={n}>
                    {i > 0 && n - shown[i - 1]! > 1 && <span className="px-1">…</span>}
                    <button
                      type="button"
                      onClick={() => setPage(n)}
                      aria-current={n === currentPage ? "page" : undefined}
                      className={`h-8 min-w-8 cursor-pointer rounded-md border px-2 font-mono ${
                        n === currentPage
                          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                          : "border-zinc-300 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
                      }`}
                    >
                      {n}
                    </button>
                  </React.Fragment>
                ))}
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= pageCount}
                aria-label={t("challenges.pagination.next")}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* RIGHT RAIL: UTC Calendar & Streak + Active Ecosystems Directory */}
      <div className="order-3 lg:sticky lg:top-20">
        <SolveDeckRightRail
          serverDateIso={serverDateIso}
          activeDayNumber={dayOfMonth}
          dailyChallenge={dailyChallenge}
          currentStreakDays={meData?.streak?.currentDays ?? 0}
          longestStreakDays={meData?.streak?.longestDays ?? 0}
          selectedEcosystem={ecosystem}
          ecosystems={ecosystemMetrics}
          onSelectEcosystem={(ecoId) => setEcosystem(ecoId)}
        />
      </div>
    </div>
  );
}
