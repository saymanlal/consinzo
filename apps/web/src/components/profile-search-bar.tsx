"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Search, ShieldCheck, Users, Wallet, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { SearchableProfile } from "@/lib/profile-search";

function shortWallet(addr: string | null): string | null {
  if (!addr) return null;
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function ProfileSearchBar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchableProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Global Cmd+K / Ctrl+K shortcut to jump straight to builder search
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
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/v1/profiles/search?q=${encodeURIComponent(query.trim())}&limit=10`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { profiles?: SearchableProfile[] };
        setResults(data.profiles ?? []);
        setActiveIndex(0);
      } catch {
        /* request aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search builders by username, name, or 0x address"
        className="cz-focus inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 text-xs text-zinc-300 transition hover:border-cyan-400/50 hover:bg-white/10 hover:text-white"
      >
        <Search className="h-3.5 w-3.5 text-cyan-300" />
        <span className="hidden lg:inline">Search profiles</span>
        <kbd className="hidden rounded border border-white/15 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 xl:inline">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-16 backdrop-blur-sm sm:pt-24"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search developer profiles"
            className="cz-dark w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 shadow-2xl"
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
                placeholder="Search @username, name, or 0x wallet address…"
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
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
                    {loading ? "Searching index…" : "No matching builders found"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Exact O(1) lookup works on @handle and full 0x public addresses, plus fast prefix matching on names.
                  </p>
                </div>
              ) : (
                <ul role="listbox" className="space-y-1">
                  {results.map((p, idx) => {
                    const wallet = shortWallet(p.walletAddress ?? null);
                    const location = [p.city, p.country].filter(Boolean).join(", ");
                    const selected = idx === activeIndex;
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
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar
                              username={p.username}
                              displayName={p.displayName}
                              avatarUrl={p.avatarUrl}
                              className="h-10 w-10 shrink-0 rounded-xl"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-white">
                                  {p.displayName}
                                </span>
                                <span className="truncate font-mono text-xs text-zinc-400">
                                  @{p.username}
                                  {p.handleExtension ? (
                                    <span className="text-cyan-300">{p.handleExtension}</span>
                                  ) : null}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-400">
                                {wallet && (
                                  <span className="inline-flex items-center gap-1 font-mono text-zinc-300">
                                    <Wallet className="h-3 w-3 text-cyan-300" />
                                    {wallet}
                                  </span>
                                )}
                                {location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {location}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {p.challengesCompleted} builds
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                              <ShieldCheck className="h-3 w-3 text-emerald-300" />
                              {p.totalPoints.toLocaleString("en-US")} pts
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-4 py-2 text-[11px] text-zinc-500">
              <span>Indexed via Hash Map + Bounded Prefix Trie + pg_trgm</span>
              <span>↑↓ navigate · ↵ open profile</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
