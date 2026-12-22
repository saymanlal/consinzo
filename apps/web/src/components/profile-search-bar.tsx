"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/i18n/link";
import { useRouter } from "@/i18n/navigation";
import { useI18n } from "@/i18n/client";
import { createPortal } from "react-dom";
import { Loader2, MapPin, Search, ShieldCheck, Sparkles, Users, Wallet, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { SearchableProfile } from "@/lib/profile-search";

function shortWallet(addr: string | null): string | null {
  if (!addr) return null;
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim().replace(/^@+/, "");
  if (!q || q.length < 2) return <>{text}</>;
  const token = q.includes(".") ? q.slice(0, q.indexOf(".")) : q;
  if (!token) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(token.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-cyan-400/25 px-0.5 text-cyan-200">{text.slice(idx, idx + token.length)}</mark>
      {text.slice(idx + token.length)}
    </>
  );
}

/** Results by normalised query, kept for the life of the page. */
const resultCache = new Map<string, SearchableProfile[]>();

export function ProfileSearchBar() {
  const { t, rich } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchableProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = query.trim().toLowerCase();
    // Queries already answered this session (e.g. after backspacing) render instantly.
    const known = resultCache.get(term);
    if (known) {
      setResults(known);
      setActiveIndex(0);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/v1/profiles/search?q=${encodeURIComponent(term)}&limit=10`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { profiles?: SearchableProfile[] };
        const profiles = data.profiles ?? [];
        if (resultCache.size >= 200) resultCache.clear();
        resultCache.set(term, profiles);
        if (!controller.signal.aborted) {
          setResults(profiles);
          setActiveIndex(0);
        }
      } catch {
        /* request aborted or offline */
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 90);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  function openResult(username: string) {
    setOpen(false);
    router.push(`/u/${username}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      openResult(results[activeIndex].username);
    }
  }

  const trimmedQuery = query.trim();

  const modal =
    open && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 px-3 pt-14 sm:pt-24"
            onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t("dashboard.search.dialogAria")}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0b0c10] text-white shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
                {loading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />
                ) : (
                  <Search className="h-4 w-4 shrink-0 text-cyan-300" />
                )}
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t("dashboard.search.placeholder")}
                  className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label={t("dashboard.search.clear")}
                    className="cursor-pointer rounded p-1 text-zinc-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="cursor-pointer rounded-md border border-white/15 px-2 py-0.5 font-mono text-[10px] text-zinc-400 hover:text-white"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-[60dvh] overflow-y-auto p-2">
                {results.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-sm font-medium text-zinc-300">
                      {loading ? t("dashboard.search.searching") : t("dashboard.search.noResults")}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {rich("dashboard.search.hint", {
                        code: (chunks) => <span className="font-mono text-zinc-300">{chunks}</span>,
                      })}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      <span>
                        {trimmedQuery
                          ? t("dashboard.search.heading.matching")
                          : t("dashboard.search.heading.top")}
                      </span>
                      <span>{t("dashboard.search.shown", { count: results.length })}</span>
                    </div>
                    <ul role="listbox" className="space-y-1">
                      {results.map((p, idx) => {
                        const wallet = shortWallet(p.walletAddress ?? null);
                        const location = [p.city, p.country].filter(Boolean).join(", ");
                        const selected = idx === activeIndex;
                        const isTopHit = Boolean(trimmedQuery) && idx === 0;
                        return (
                          <li key={p.username}>
                            <Link
                              href={`/u/${p.username}`}
                              onClick={() => setOpen(false)}
                              onMouseEnter={() => setActiveIndex(idx)}
                              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                                selected
                                  ? "border border-cyan-400/40 bg-cyan-400/10"
                                  : "border border-transparent hover:bg-white/[0.04]"
                              }`}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <Avatar
                                  username={p.username}
                                  displayName={p.displayName}
                                  avatarUrl={p.avatarUrl}
                                  className="h-9 w-9 shrink-0 rounded-xl"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span className="truncate text-sm font-semibold text-white">
                                      <HighlightMatch text={p.displayName} query={query} />
                                    </span>
                                    <span className="truncate font-mono text-xs text-zinc-400">
                                      <HighlightMatch text={p.username} query={query} />
                                      {p.handleExtension ? (
                                        <span className="text-cyan-300">{p.handleExtension}</span>
                                      ) : null}
                                    </span>
                                    {isTopHit && (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-cyan-200">
                                        <Sparkles className="h-2.5 w-2.5" />
                                        {t("dashboard.search.bestMatch")}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-400">
                                    {wallet && (
                                      <span className="inline-flex items-center gap-1 font-mono text-zinc-300">
                                        <Wallet className="h-3 w-3 text-cyan-300" />
                                        {wallet}
                                      </span>
                                    )}
                                    {location && (
                                      <span className="inline-flex items-center gap-1 truncate">
                                        <MapPin className="h-3 w-3 shrink-0" />
                                        {location}
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1">
                                      <Users className="h-3 w-3 shrink-0" />
                                      {t("dashboard.search.builds", { count: p.challengesCompleted })}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                                <ShieldCheck className="h-3 w-3 text-emerald-300" />
                                {t("shell.account.points", { points: p.totalPoints })}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2 text-[11px] text-zinc-500">
                <span className="truncate">{t("dashboard.search.footer")}</span>
                <span className="shrink-0">{t("dashboard.search.enterOpen")}</span>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("dashboard.search.triggerAria")}
        className="cz-focus inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 text-xs text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white md:w-44 lg:w-52 md:justify-between"
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <Search className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          <span className="hidden truncate text-zinc-400 md:inline">{t("dashboard.search.trigger")}</span>
        </span>
        <kbd className="hidden rounded border border-white/15 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 md:inline">
          ⌘K
        </kbd>
      </button>
      {modal}
    </>
  );
}
