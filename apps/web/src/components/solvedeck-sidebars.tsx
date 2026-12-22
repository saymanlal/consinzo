"use client";

import React, { useMemo, useState } from "react";
import Link from "@/i18n/link";
import {
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  Flame,
  GraduationCap,
  Layers,
  Library,
  Lock,
  Search,
  Shield,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { useI18n } from "@/i18n/client";

export type KindFilter = "all" | "problem-solving" | "engineering" | "security" | "multi-language";
export type StatusFilter = "all" | "todo" | "attempted" | "solved" | "saved";

export interface LeftRailProps {
  kind: KindFilter;
  status: StatusFilter;
  signedIn: boolean;
  solvedCount: number;
  totalCount: number;
  basicsCount: number;
  securityCount: number;
  savedCount: number;
  currentStreakDays: number;
  totalPoints: number;
  onSelectView: (nextKind: KindFilter, nextStatus?: StatusFilter) => void;
}

export function SolveDeckLeftRail({
  kind,
  status,
  signedIn,
  solvedCount,
  totalCount,
  basicsCount,
  securityCount,
  savedCount,
  currentStreakDays,
  totalPoints,
  onSelectView,
}: LeftRailProps) {
  const { t } = useI18n();
  const navItems: Array<{
    id: string;
    label: string;
    badge?: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: "library",
      label: t("challenges.rail.library"),
      badge: String(totalCount),
      icon: Library,
      active: kind === "all" && status !== "saved",
      onClick: () => onSelectView("all", "all"),
    },
    {
      id: "basics",
      label: t("challenges.rail.basics"),
      badge: String(basicsCount),
      icon: Cpu,
      active: kind === "problem-solving",
      onClick: () => onSelectView("problem-solving", "all"),
    },
    {
      id: "engineering",
      label: t("challenges.rail.engineering"),
      icon: Layers,
      active: kind === "engineering",
      onClick: () => onSelectView("engineering", "all"),
    },
    {
      id: "security",
      label: t("challenges.rail.security"),
      badge: String(securityCount),
      icon: Shield,
      active: kind === "security",
      onClick: () => onSelectView("security", "all"),
    },
    {
      id: "saved",
      label: t("challenges.rail.saved"),
      badge: savedCount > 0 ? String(savedCount) : undefined,
      icon: Bookmark,
      active: status === "saved",
      onClick: () => onSelectView("all", status === "saved" ? "all" : "saved"),
    },
  ];

  const solvePct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  return (
    <aside className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="px-2.5 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          SolveDeck
        </div>
        <nav aria-label={t("challenges.rail.tracksAria")} className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                  item.active
                    ? "bg-slate-900 text-white dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                      item.active
                        ? "bg-white/15 text-white"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="my-2.5 border-t border-zinc-200 dark:border-zinc-800" />

        <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          {t("challenges.rail.studyExplore")}
        </div>
        <div className="space-y-1">
          <Link
            href="/academy"
            className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
          >
            <span className="inline-flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
              {t("challenges.rail.studyPlans")}
            </span>
            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300">
              {t("shell.nav.academy")}
            </span>
          </Link>
          <Link
            href="/competitions"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
          >
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
            {t("shell.nav.competitions")}
          </Link>
          <Link
            href="/ecosystems"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
          >
            <Compass className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {t("challenges.rail.chainsDirectory")}
          </Link>
        </div>
      </div>

      {/* Account / Session Card mirroring left rail CTA */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        {signedIn ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-900 dark:text-white">{t("challenges.progress.title")}</span>
              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                {solvePct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${solvePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
              <span>
                {t("challenges.rail.solvedCount", { solved: solvedCount, total: totalCount })}
              </span>
              <span>{t("challenges.rail.points", { points: totalPoints })}</span>
            </div>
            {currentStreakDays > 0 && (
              <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                <Flame className="h-3.5 w-3.5 shrink-0" />
                {t("challenges.rail.streak", { count: currentStreakDays })}
              </div>
            )}
            <Link
              href="/dashboard"
              className="block w-full rounded-lg border border-zinc-200 py-1.5 text-center text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {t("challenges.rail.openDashboard")}
            </Link>
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              <Lock className="h-4 w-4" />
            </div>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {t("challenges.rail.signInPrompt")}
            </p>
            <Link
              href="/auth?next=/challenges"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              <UserRound className="h-3.5 w-3.5" />
              {t("shell.nav.signIn")}
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}

export interface EcosystemMetric {
  id: string;
  name: string;
  count: number;
  solvedCount: number;
}

export interface RightRailProps {
  serverDateIso: string;
  activeDayNumber: number;
  dailyChallenge?: { slug: string; title: string; difficulty: string; number: number };
  currentStreakDays: number;
  longestStreakDays: number;
  selectedEcosystem: string;
  ecosystems: readonly EcosystemMetric[];
  onSelectEcosystem: (ecosystemId: string) => void;
}

/** Sunday to Saturday, as UTC dates, so the column initials follow the visitor's language. */
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6].map((offset) => Date.UTC(2023, 0, 1 + offset));

export function SolveDeckRightRail({
  serverDateIso,
  activeDayNumber,
  dailyChallenge,
  currentStreakDays,
  longestStreakDays,
  selectedEcosystem,
  ecosystems,
  onSelectEcosystem,
}: RightRailProps) {
  const { t, date } = useI18n();
  const [ecoSearch, setEcoSearch] = useState("");
  const [ecoPage, setEcoPage] = useState(0);

  // Build deterministic UTC month grid from serverDateIso (YYYY-MM-DD) so SSR === Client hydration
  const calendar = useMemo(() => {
    const parts = serverDateIso.split("-").map(Number);
    const year = parts[0] || 2026;
    const monthIdx = (parts[1] || 1) - 1;
    const todayDate = parts[2] || 1;
    const firstWeekday = new Date(Date.UTC(year, monthIdx, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
    const monthStart = Date.UTC(year, monthIdx, 1);

    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    return { monthStart, todayDate, cells };
  }, [serverDateIso]);

  const filteredEcosystems = useMemo(() => {
    const q = ecoSearch.trim().toLowerCase();
    const sorted = [...ecosystems].sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const ai = ECOSYSTEM_REGISTRY.findIndex((e) => e.id === a.id);
      const bi = ECOSYSTEM_REGISTRY.findIndex((e) => e.id === b.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    if (!q) return sorted;
    return sorted.filter(
      (e) => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)
    );
  }, [ecosystems, ecoSearch]);

  const pageSize = 7;
  const maxEcoPage = Math.max(0, Math.ceil(filteredEcosystems.length / pageSize) - 1);
  const safePage = Math.min(ecoPage, maxEcoPage);
  const visibleEcosystems = filteredEcosystems.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize
  );

  return (
    <aside className="space-y-4">
      {/* Card 1: UTC Calendar & Featured Daily Challenge */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-500" />
              {t("challenges.calendar.day", { day: activeDayNumber })}
            </div>
            <div className="text-[11px] text-zinc-500">
              {date(calendar.monthStart, { month: "short", year: "numeric", timeZone: "UTC" })}
            </div>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Flame className="h-3 w-3" />
            {t("challenges.calendar.streakShort", { count: currentStreakDays })}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-zinc-400">
          {WEEKDAYS.map((w, idx) => (
            <span key={idx}>{date(w, { weekday: "narrow", timeZone: "UTC" })}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px]">
          {calendar.cells.map((day, idx) =>
            day === null ? (
              <span key={`empty-${idx}`} className="h-6" />
            ) : (
              <span
                key={day}
                className={`flex h-6 items-center justify-center rounded-full ${
                  day === calendar.todayDate
                    ? "bg-emerald-500 font-bold text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {day}
              </span>
            )
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-800/50">
          <span className="text-zinc-600 dark:text-zinc-400">{t("challenges.calendar.longestStreak")}</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-white">
            {t("challenges.calendar.days", { count: longestStreakDays })}
          </span>
        </div>

        {dailyChallenge && (
          <Link
            href={`/challenges/${dailyChallenge.slug}`}
            className="block rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-xs transition hover:border-blue-400 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:hover:border-cyan-400/60"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> {t("challenges.calendar.todaysPick")}
              </span>
              <span className="font-mono">#{dailyChallenge.number}</span>
            </div>
            <div className="mt-1 truncate font-semibold text-zinc-900 dark:text-white">
              {dailyChallenge.title}
            </div>
          </Link>
        )}
      </div>

      {/* Card 2: Ecosystem & Blockchain Breakdown (Quick Click-to-Filter) */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-900 dark:text-white">
            {t("challenges.ecosystems.title")}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setEcoPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              aria-label={t("challenges.ecosystems.previous")}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setEcoPage((p) => Math.min(maxEcoPage, p + 1))}
              disabled={safePage >= maxEcoPage}
              aria-label={t("challenges.ecosystems.next")}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
          <input
            type="search"
            value={ecoSearch}
            onChange={(e) => {
              setEcoSearch(e.target.value);
              setEcoPage(0);
            }}
            placeholder={t("challenges.ecosystems.searchPlaceholder")}
            aria-label={t("challenges.ecosystems.searchAria")}
            className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-8 pr-2.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-slate-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>

        <div className="space-y-1.5">
          {visibleEcosystems.map((eco) => {
            const active = selectedEcosystem === eco.id;
            return (
              <button
                key={eco.id}
                type="button"
                onClick={() => onSelectEcosystem(active ? "all" : eco.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                  active
                    ? "border border-blue-500 bg-blue-50 text-blue-900 dark:border-cyan-400/50 dark:bg-cyan-500/15 dark:text-cyan-100"
                    : "border border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/70"
                }`}
              >
                <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                  {eco.name}
                </span>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:bg-zinc-800 dark:text-amber-300">
                  {t("challenges.ecosystems.problems", { count: eco.count })}
                </span>
              </button>
            );
          })}
          {visibleEcosystems.length === 0 && (
            <p className="py-3 text-center text-[11px] text-zinc-500">{t("challenges.ecosystems.empty")}</p>
          )}
        </div>
      </div>
    </aside>
  );
}
