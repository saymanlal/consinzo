"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDashed,
  Search,
  Shield,
  Shuffle,
  X,
} from "lucide-react";
import { CHALLENGE_CATEGORIES } from "@consinzo/shared";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { Card, Input } from "@consinzo/ui";

import { DifficultyBadge } from "@/components/difficulty-badge";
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
type KindFilter = "all" | "problem-solving" | "engineering" | "security" | "multi-language";
type StatusFilter = "all" | "todo" | "attempted" | "solved" | "saved";

const SELECT =
  "h-9 rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-800 focus:border-slate-900 focus:outline-none";

const ECOSYSTEM_ORDER = new Map<string, number>(ECOSYSTEM_REGISTRY.map((eco, i) => [eco.id, i]));

/**
 * The list's own order, which also gives every problem its number.
 *
 * Easiest level first. Inside a level the problem-solving basics come first (shortest
 * first), because you learn a language before you build on a blockchain with it. The rest
 * of the level takes one challenge from each blockchain in turn, so the top of the list is
 * not all from the largest blockchain. With `mixEcosystems` off (a blockchain is already
 * chosen) the rest is simply A to Z.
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
  user?: { id: string } | null;
  bookmarks?: string[];
  unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
}

export function ChallengeCatalogueClient({
  initialChallenges,
}: {
  initialChallenges: CatalogueItem[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [ecosystem, setEcosystem] = useState("all");
  const [difficulty, setDifficulty] = useState<"all" | DifficultyTier>("all");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("number");
  const [dir, setDir] = useState<SortDir>("asc");
  // The page belongs to one set of filters: when they change, the list starts at page 1 again.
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
    // "easiest", "hardest" and "points" are the names older links used.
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
  const usedCategories = useMemo(
    () => new Set(initialChallenges.map((c) => c.category)),
    [initialChallenges]
  );

  /** Every problem's number: its place in the full list's own order. Never depends on filters. */
  const numberOf = useMemo(() => {
    const map = new Map<string, number>();
    ladderOrder(initialChallenges, true).forEach((c, i) => map.set(c.slug, i + 1));
    return map;
  }, [initialChallenges]);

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
  // A page number read from the URL is tied to the filters that came with it.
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

  // Progress per level over the whole list, for the signed-in solver.
  const progress = useMemo(() => {
    return DIFFICULTY_TIERS.map((tier) => {
      const inTier = initialChallenges.filter((c) => normalizeDifficulty(c.difficulty) === tier);
      return {
        tier,
        total: inTier.length,
        solved: inTier.filter((c) => passedSlugs.has(c.slug)).length,
      };
    }).filter((p) => p.total > 0);
  }, [initialChallenges, passedSlugs]);

  const basicsCount = useMemo(
    () => initialChallenges.filter(isProblemSolving).length,
    [initialChallenges]
  );

  const KIND_TABS: Array<{ id: KindFilter; label: string; hint: string }> = [
    { id: "all", label: "All problems", hint: "Everything in SolveDeck" },
    {
      id: "problem-solving",
      label: `Problem solving basics (${basicsCount})`,
      hint: "Pure logic problems to learn the language first. No blockchain knowledge needed.",
    },
    { id: "engineering", label: "Smart contracts", hint: "Build real contracts" },
    { id: "security", label: "Security missions", hint: "Find and fix vulnerabilities" },
    { id: "multi-language", label: "Multi-language", hint: "The same problem in several languages" },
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
          className="inline-flex cursor-pointer items-center gap-1 rounded font-semibold uppercase tracking-wider hover:text-zinc-900"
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

  const firstShown = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastShown = Math.min(currentPage * pageSize, filtered.length);

  return (
    <div className="space-y-4">
      {signedIn && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 sm:px-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Solved
            </div>
            <div className="font-mono text-xl font-semibold text-zinc-900">
              {passedSlugs.size}
              <span className="text-sm font-normal text-zinc-500"> / {initialChallenges.length}</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap gap-x-5 gap-y-2">
            {progress.map((p) => {
              const meta = DIFFICULTY_META[p.tier];
              const pct = p.total > 0 ? Math.round((p.solved / p.total) * 100) : 0;
              return (
                <div key={p.tier} className="min-w-[110px] flex-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden />
                      {meta.label}
                    </span>
                    <span className="font-mono">
                      {p.solved}/{p.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div className={`h-full rounded-full ${meta.dot}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div role="tablist" aria-label="Problem type" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {KIND_TABS.map((tab) => {
          const active = kind === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={tab.hint}
              onClick={() => setKind(tab.id)}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by number, name or topic, for example 12, vault, array…"
              aria-label="Search problems"
              className="h-9 pl-9 text-sm"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            aria-label="Status"
            className={SELECT}
          >
            <option value="all">Status: any</option>
            <option value="todo">To do</option>
            <option value="attempted">Attempted</option>
            <option value="solved">Solved</option>
            <option value="saved">Saved</option>
          </select>

          <select
            value={ecosystem}
            onChange={(e) => setEcosystem(e.target.value)}
            aria-label="Blockchain"
            className={SELECT}
          >
            <option value="all">All blockchains</option>
            {ECOSYSTEM_REGISTRY.filter((eco) => usedEcosystems.has(eco.id)).map((eco) => (
              <option key={eco.id} value={eco.id}>
                {eco.name}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Language"
            className={SELECT}
          >
            <option value="all">All languages</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Topic"
            className={SELECT}
          >
            <option value="all">All topics</option>
            {CHALLENGE_CATEGORIES.filter((cat) => usedCategories.has(cat.id)).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={pickRandom}
            disabled={filtered.length === 0}
            title="Open a random unsolved problem from this list"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Pick one
          </button>
        </div>

        <div role="group" aria-label="Difficulty" className="-mx-1 flex gap-2 overflow-x-auto px-1">
          <button
            type="button"
            aria-pressed={difficulty === "all"}
            onClick={() => setDifficulty("all")}
            className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              difficulty === "all"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            All levels
            <span className="ml-1.5 font-mono opacity-70">{matchesOtherFilters.length}</span>
          </button>
          {DIFFICULTY_TIERS.map((tier) => {
            const meta = DIFFICULTY_META[tier];
            const active = difficulty === tier;
            return (
              <button
                key={tier}
                type="button"
                aria-pressed={active}
                title={meta.blurb}
                onClick={() => setDifficulty(active ? "all" : tier)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? `${meta.light} ring-2 ring-slate-900/80`
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden />
                {meta.label}
                <span className="font-mono opacity-60">{tierCounts[tier]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <p aria-live="polite">
            <span className="font-semibold text-zinc-900">{filtered.length}</span> of{" "}
            {initialChallenges.length} problems
            {!signedIn && meData !== undefined && (
              <span className="ml-2">
                ·{" "}
                <Link href="/auth" className="font-medium text-blue-700 hover:underline">
                  Sign in
                </Link>{" "}
                to track what you solved
              </span>
            )}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded font-medium text-blue-700 hover:underline"
            >
              <X className="h-3 w-3" />
              Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-zinc-900">No matching problems</p>
          <p className="mt-1 text-xs text-zinc-500">
            Nothing fits these filters yet. Try another level or clear the filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 cursor-pointer rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Clear filters
          </button>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-zinc-200 text-[11px] text-zinc-500">
              <tr>
                <th scope="col" className="w-12 py-2.5 pl-4 pr-2 font-semibold uppercase tracking-wider">
                  <span className="sr-only">Status</span>
                </th>
                <SortHeader label="#" column="number" className="hidden w-14 px-2 py-2.5 sm:table-cell" />
                <SortHeader label="Title" column="title" className="px-2 py-2.5" />
                <th scope="col" className="hidden px-2 py-2.5 font-semibold uppercase tracking-wider md:table-cell">
                  Blockchain
                </th>
                <th scope="col" className="hidden px-2 py-2.5 font-semibold uppercase tracking-wider lg:table-cell">
                  Language
                </th>
                <SortHeader label="Difficulty" column="difficulty" className="hidden px-2 py-2.5 sm:table-cell" />
                <SortHeader label="Points" column="points" className="hidden px-2 py-2.5 text-right sm:table-cell" />
                <th scope="col" className="w-28 py-2.5 pl-2 pr-4 text-right font-semibold uppercase tracking-wider">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => {
                const passed = passedSlugs.has(c.slug);
                const attempted = !passed && attemptedSlugs.has(c.slug);
                const saved = bookmarked.has(c.slug);
                const basics = isProblemSolving(c);
                return (
                  <tr
                    key={c.slug}
className="border-b border-zinc-100 last:border-b-0 hover:bg-zinc-50"
                  >
                    <td className="py-2.5 pl-4 pr-2">
                      {passed ? (
                        <span title="Solved">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-label="Solved" />
                        </span>
                      ) : attempted ? (
                        <span title="Attempted">
                          <CircleDashed className="h-4 w-4 text-amber-500" aria-label="Attempted" />
                        </span>
                      ) : (
                        <Circle className="h-4 w-4 text-zinc-300" aria-label="Not started" />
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
                          className="truncate font-medium text-zinc-900 hover:text-blue-700 hover:underline"
                        >
                          <span className="font-mono text-xs font-normal text-zinc-500 sm:hidden">
                            {numberOf.get(c.slug)}.{" "}
                          </span>
                          {c.title}
                        </Link>
                        {c.is_security_mission && (
                          <span title="Security mission" className="shrink-0">
                            <Shield className="h-3.5 w-3.5 text-rose-500" aria-label="Security mission" />
                          </span>
                        )}
                        {basics && (
                          <span className="hidden shrink-0 rounded border border-zinc-300 px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-zinc-600 sm:inline">
                            Basics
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
                    <td className="hidden whitespace-nowrap px-2 py-2.5 text-xs text-zinc-600 md:table-cell">
                      {ecosystemShort.get(c.ecosystem) ?? c.ecosystem}
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 font-mono text-xs text-zinc-600 lg:table-cell">
                      {c.language}
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 sm:table-cell">
                      <DifficultyBadge difficulty={c.difficulty} />
                    </td>
                    <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono text-xs text-zinc-600 sm:table-cell">
                      {c.max_points}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleBookmark(c.slug)}
                          title={saved ? "Remove from saved" : "Save for later"}
                          aria-label={`${saved ? "Remove bookmark from" : "Bookmark"} ${c.title}`}
                          aria-pressed={saved}
                          className="cursor-pointer rounded p-1 text-zinc-400 hover:text-violet-500"
                        >
                          <Bookmark className={`h-4 w-4 ${saved ? "fill-violet-500 text-violet-500" : ""}`} />
                        </button>
                        <Link href={`/workspace/${c.slug}`} className="cz-mini cz-mini-solid">
                          {passed ? "Again" : "Solve"}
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

      {filtered.length > 0 && (
        <nav
          aria-label="Pages"
          className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="cz-page-size">Per page</label>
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
              {firstShown}–{lastShown} of {filtered.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-zinc-300 bg-white hover:bg-zinc-50"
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
              aria-label="Next page"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
