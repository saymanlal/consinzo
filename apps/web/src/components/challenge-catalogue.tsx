"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookOpen, CheckCircle2, Code2, Search, Shield } from "lucide-react";
import { CHALLENGE_CATEGORIES } from "@consinzo/shared";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { Badge, Card, Input } from "@consinzo/ui";

import { DifficultyBadge } from "@/components/difficulty-badge";
import {
  DIFFICULTY_META,
  DIFFICULTY_TIERS,
  normalizeDifficulty,
  type DifficultyTier,
} from "@/lib/difficulty";

/** Only what a catalogue card needs, so the page payload stays small with hundreds of challenges. */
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
  language_variants_count?: number;
}

const PAGE_SIZE = 24;

type SortKey = "recommended" | "easiest" | "hardest" | "points" | "title";
type KindFilter = "all" | "engineering" | "security" | "multi-language";

const SELECT =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-800 focus:border-slate-900 focus:outline-none";

/** Rail colour on a tile, by difficulty rank (1 = Beginner … 6 = Legend). */
const TIER_COLORS = ["#34d399", "#2dd4bf", "#38bdf8", "#fbbf24", "#fb7185", "#a78bfa"];

/** What each level heading says in the default view. */
const TIER_HEADINGS: Record<DifficultyTier, string> = {
  beginner: "start here",
  easy: "one clear pattern",
  normal: "several moving parts",
  intermediate: "standards and tricky cases",
  hard: "protocol-level design",
  legend: "audit depth",
};

const ECOSYSTEM_ORDER = new Map<string, number>(ECOSYSTEM_REGISTRY.map((eco, i) => [eco.id, i]));

/**
 * The default order: easiest level first, and inside each level one challenge from each
 * blockchain in turn, so the top of the list is not all from the largest blockchain.
 * With `mixEcosystems` off (a blockchain is already chosen) each level is simply A to Z.
 */
export function ladderOrder(list: readonly CatalogueItem[], mixEcosystems: boolean): CatalogueItem[] {
  const out: CatalogueItem[] = [];
  for (const tier of DIFFICULTY_TIERS) {
    const inTier = list
      .filter((c) => normalizeDifficulty(c.difficulty) === tier)
      .sort((a, b) => a.title.localeCompare(b.title));
    if (!mixEcosystems) {
      out.push(...inTier);
      continue;
    }
    const queues = new Map<string, CatalogueItem[]>();
    for (const c of inTier) {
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

export function ChallengeCatalogueClient({
  initialChallenges,
}: {
  initialChallenges: CatalogueItem[];
}) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [ecosystem, setEcosystem] = useState("all");
  const [difficulty, setDifficulty] = useState<"all" | DifficultyTier>("all");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [hydrated, setHydrated] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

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
    if (k === "engineering" || k === "security" || k === "multi-language") setKind(k);
    const so = params.get("sort");
    if (so === "easiest" || so === "hardest" || so === "points" || so === "title") setSort(so);
    setHydrated(true);
  }, []);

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
    if (sort !== "recommended") params.set("sort", sort);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [hydrated, query, ecosystem, difficulty, category, language, kind, sort]);

  const languages = useMemo(
    () => [...new Set(initialChallenges.map((c) => c.language))].sort(),
    [initialChallenges]
  );
  const usedEcosystems = useMemo(
    () => new Set(initialChallenges.map((c) => c.ecosystem)),
    [initialChallenges]
  );
  const ecosystemNames = useMemo(
    () => new Map<string, string>(ECOSYSTEM_REGISTRY.map((eco) => [eco.id, eco.name])),
    []
  );
  const usedCategories = useMemo(
    () => new Set(initialChallenges.map((c) => c.category)),
    [initialChallenges]
  );

  const { data: meData } = useQuery<{
    bookmarks?: string[];
    unlocks?: Array<{ challengeSlug: string; passed: boolean }>;
  }>({
    queryKey: ["auth-me"],
    queryFn: async () => (await fetch("/api/v1/auth/me")).json(),
  });

  const bookmarked = useMemo(() => new Set(meData?.bookmarks ?? []), [meData?.bookmarks]);
  const passedSlugs = useMemo(
    () => new Set((meData?.unlocks ?? []).filter((u) => u.passed).map((u) => u.challengeSlug)),
    [meData?.unlocks]
  );

  // Everything except the tier filter, so each tier chip can show how many it would match.
  const matchesOtherFilters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialChallenges.filter((c) => {
      if (ecosystem !== "all" && c.ecosystem !== ecosystem) return false;
      if (category !== "all" && c.category !== category) return false;
      if (language !== "all" && c.language !== language) return false;
      if (kind === "security" && !c.is_security_mission) return false;
      if (kind === "engineering" && c.is_security_mission) return false;
      if (kind === "multi-language" && !(c.language_variants_count && c.language_variants_count > 0)) {
        return false;
      }
      if (
        q &&
        !c.slug.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !c.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [initialChallenges, query, ecosystem, category, language, kind]);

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
    const list = matchesOtherFilters.filter(
      (c) => difficulty === "all" || normalizeDifficulty(c.difficulty) === difficulty
    );
    if (sort === "recommended") return ladderOrder(list, ecosystem === "all");
    const sorted = [...list];
    if (sort === "easiest") {
      sorted.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title));
    } else if (sort === "hardest") {
      sorted.sort((a, b) => rank(b) - rank(a) || a.title.localeCompare(b.title));
    } else if (sort === "points") {
      sorted.sort((a, b) => b.max_points - a.max_points || rank(b) - rank(a));
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }, [matchesOtherFilters, difficulty, sort, ecosystem]);

  // Any change to the result set starts again from the first page.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, ecosystem, difficulty, category, language, kind, sort]);

  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const activeFilterCount =
    Number(Boolean(query.trim())) +
    Number(ecosystem !== "all") +
    Number(difficulty !== "all") +
    Number(category !== "all") +
    Number(language !== "all") +
    Number(kind !== "all");

  function clearFilters() {
    setQuery("");
    setEcosystem("all");
    setDifficulty("all");
    setCategory("all");
    setLanguage("all");
    setKind("all");
  }

  async function toggleBookmark(slug: string) {
    const res = await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeSlug: slug }),
    });
    if (res.ok) {
      await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    }
  }

  // In the default view the list is split under a heading per level.
  const groups = useMemo(() => {
    if (sort !== "recommended") return [{ key: "all", tier: null, items: visible }];
    const out: Array<{ key: string; tier: (typeof DIFFICULTY_META)[DifficultyTier]; items: CatalogueItem[] }> = [];
    for (const c of visible) {
      const tier = DIFFICULTY_META[normalizeDifficulty(c.difficulty)];
      const last = out[out.length - 1];
      if (last && last.tier.id === tier.id) last.items.push(c);
      else out.push({ key: tier.id, tier, items: [c] });
    }
    return out;
  }, [sort, visible]);

  const tierTotals = useMemo(() => {
    const counts = Object.fromEntries(DIFFICULTY_TIERS.map((t) => [t, 0])) as Record<DifficultyTier, number>;
    for (const c of filtered) counts[normalizeDifficulty(c.difficulty)] += 1;
    return counts;
  }, [filtered]);

  function renderTile(c: CatalogueItem) {
            const tier = DIFFICULTY_META[normalizeDifficulty(c.difficulty)];
            const passed = passedSlugs.has(c.slug);
            return (
              <Card
                key={c.slug}
                className="cz-ctile"
                style={{ "--tier": TIER_COLORS[tier.rank - 1] ?? TIER_COLORS[0] } as React.CSSProperties}
              >
                <span className="cz-ctile-rail" aria-hidden />
                {passed && (
                  <span className="cz-ctile-done">
                    <CheckCircle2 className="h-3 w-3" />
                    Solved
                  </span>
                )}

                <div className="cz-pop flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <DifficultyBadge difficulty={c.difficulty} />
                    {c.is_security_mission && (
                      <Badge tone="red">
                        <Shield className="mr-1 h-3 w-3" />
                        Security
                      </Badge>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(c.slug)}
                    title="Save for later (needs an account)"
                    aria-label={`Bookmark ${c.title}`}
                    aria-pressed={bookmarked.has(c.slug)}
                    className={`shrink-0 cursor-pointer text-zinc-400 hover:text-violet-500 ${passed ? "mr-14" : ""}`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${bookmarked.has(c.slug) ? "fill-violet-500 text-violet-500" : ""}`}
                    />
                  </button>
                </div>

                <Link href={`/challenges/${c.slug}`} className="cz-pop-lg mt-3 block">
                  <h3 className="cz-ctile-title">{c.title}</h3>
                </Link>
                <p className="cz-pop mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                  {c.description}
                </p>

                <div className="cz-pop mb-4 mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-zinc-500">
                  <span>{ecosystemNames.get(c.ecosystem) ?? c.ecosystem}</span>
                  <span aria-hidden>·</span>
                  <span>{c.language}</span>
                  <span aria-hidden>·</span>
                  <span>{c.max_points} pts</span>
                </div>

                <div className="cz-ctile-foot cz-pop">
                  <Link href={`/challenges/${c.slug}`} className="cz-mini cz-mini-ghost">
                    <BookOpen className="h-3 w-3" />
                    Read task
                  </Link>
                  <Link href={`/workspace/${c.slug}`} className="cz-mini cz-mini-solid">
                    <Code2 className="h-3 w-3" />
                    {passed ? "Solve again" : "Solve"}
                  </Link>
                </div>
              </Card>
            );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
        <h2 className="cz-section-title">
          <Search className="h-4 w-4 text-violet-500" />
          Find a challenge
        </h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or topic, for example token, vault, NFT…"
            aria-label="Search challenges"
            className="h-10 pl-9"
          />
        </div>

        <p className="text-xs text-zinc-500">
          New here? Choose <span className="font-semibold text-zinc-900">Beginner</span>. The
          levels go from easiest on the left to hardest on the right.
        </p>
        <div role="group" aria-label="Difficulty" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <button
            type="button"
            aria-pressed={difficulty === "all"}
            onClick={() => setDifficulty("all")}
            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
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
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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

          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as KindFilter)}
            aria-label="Type"
            className={SELECT}
          >
            <option value="all">All types</option>
            <option value="engineering">Build challenges</option>
            <option value="security">Security missions (find and fix bugs)</option>
            <option value="multi-language">Available in several languages</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort"
            className={SELECT}
          >
            <option value="recommended">Sort: easiest first, blockchains mixed</option>
            <option value="easiest">Sort: easiest first, A to Z</option>
            <option value="hardest">Sort: hardest first</option>
            <option value="points">Sort: most points</option>
            <option value="title">Sort: A to Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <p aria-live="polite">
            Showing <span className="font-semibold text-zinc-900">{filtered.length}</span> of{" "}
            {initialChallenges.length} challenges
            {passedSlugs.size > 0 && (
              <span className="ml-2 text-emerald-700 dark:text-emerald-400">
                · {passedSlugs.size} solved
              </span>
            )}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer rounded font-medium text-blue-700 hover:underline"
            >
              Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-zinc-900">No matching challenges</p>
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
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.key} className="space-y-4" aria-label={group.tier?.label}>
              {group.tier && (
                <div className="cz-tier-head">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${group.tier.dot}`} aria-hidden />
                  <h2>
                    {group.tier.label}
                    <span> — {TIER_HEADINGS[group.tier.id]}</span>
                  </h2>
                  <p>{group.tier.blurb}</p>
                  <span className="cz-tier-count">
                    {tierTotals[group.tier.id]} challenge{tierTotals[group.tier.id] === 1 ? "" : "s"}
                  </span>
                </div>
              )}
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {group.items.map((c) => renderTile(c))}
              </div>
            </section>
          ))}
        </div>
      )}

      {filtered.length > visible.length && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="cursor-pointer rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
          </button>
          <p className="text-xs text-zinc-500">
            {visible.length} of {filtered.length} shown
          </p>
        </div>
      )}
    </div>
  );
}
