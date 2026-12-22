"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/i18n/link";
import { useRouter } from "@/i18n/navigation";
import { createPortal } from "react-dom";
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { Loader2, Lock, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { formatDeveloperHandle } from "@/lib/handle-extensions";
import type { ConnectionKind, ProfileConnection, ProfileConnectionPage } from "@/lib/social";
import {
  connectionsKey,
  fetchConnections,
  requestFollow,
  socialKey,
  SocialApiError,
} from "@/lib/social-client";

const TABS: Array<{ kind: ConnectionKind; label: string }> = [
  { kind: "followers", label: "Followers" },
  { kind: "following", label: "Following" },
];

const EMPTY_COPY: Record<ConnectionKind, string> = {
  followers: "No followers yet.",
  following: "Not following anyone yet.",
};

/** Followers / Following sheet for a profile, loaded a page at a time as the reader scrolls. */
export function ProfileConnectionsDialog({
  username,
  initialKind,
  counts,
  viewerIsAuthenticated,
  onClose,
}: {
  username: string;
  initialKind: ConnectionKind;
  counts: Record<ConnectionKind, number>;
  viewerIsAuthenticated: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ConnectionKind>(initialKind);
  const [mounted, setMounted] = useState(false);
  const [pendingUser, setPendingUser] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const query = useInfiniteQuery({
    queryKey: connectionsKey(username, kind),
    queryFn: ({ pageParam }) => fetchConnections(username, kind, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: 0,
    retry: false,
  });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  useEffect(() => {
    setMounted(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { root: scrollRef.current, rootMargin: "160px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, kind, mounted]);

  async function toggleRowFollow(person: ProfileConnection) {
    if (!viewerIsAuthenticated) {
      router.push(`/auth?next=${encodeURIComponent(`/u/${username}`)}`);
      return;
    }
    const next = !person.isFollowing;
    const patchRow = (isFollowing: boolean) =>
      queryClient.setQueryData<InfiniteData<ProfileConnectionPage>>(
        connectionsKey(username, kind),
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.username === person.username ? { ...item, isFollowing } : item
              ),
            })),
          }
      );

    setActionError(null);
    setPendingUser(person.username);
    patchRow(next);
    try {
      await requestFollow(person.username, next);
      // Counters on the open profile (and on the row's own profile) may have moved.
      void queryClient.invalidateQueries({ queryKey: socialKey(username) });
      void queryClient.invalidateQueries({ queryKey: socialKey(person.username) });
    } catch (err) {
      patchRow(!next);
      setActionError(err instanceof SocialApiError ? err.message : "Could not update follow.");
    } finally {
      setPendingUser(null);
    }
  }

  if (!mounted) return null;

  const people = query.data?.pages.flatMap((page) => page.items) ?? [];
  const isPrivateError = query.error instanceof SocialApiError && query.error.status === 403;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`@${username} connections`}
        className="flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-2xl border border-white/15 bg-[#0b0c10] text-zinc-100 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          <p className="truncate font-mono text-sm text-zinc-300">@{username}</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cz-focus grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div role="tablist" className="mt-2 grid grid-cols-2 border-b border-white/10">
          {TABS.map((tab) => {
            const active = tab.kind === kind;
            return (
              <button
                key={tab.kind}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActionError(null);
                  setKind(tab.kind);
                }}
                className={`cz-focus -mb-px cursor-pointer border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border-cyan-400 text-white"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}{" "}
                <span className="font-mono text-xs text-zinc-500">
                  {counts[tab.kind].toLocaleString("en-US")}
                </span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <p role="alert" className="border-b border-rose-400/20 bg-rose-500/10 px-5 py-2 text-xs text-rose-200">
            {actionError}
          </p>
        )}

        <div ref={scrollRef} className="min-h-[220px] flex-1 overflow-y-auto px-2 py-2">
          {query.isPending ? (
            <div className="grid h-40 place-items-center text-zinc-500">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : query.isError ? (
            <div className="grid h-40 place-items-center px-6 text-center text-xs text-zinc-400">
              {isPrivateError ? (
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5" /> This profile is private.
                </span>
              ) : (
                <span>
                  Could not load this list.{" "}
                  <button
                    type="button"
                    onClick={() => void query.refetch()}
                    className="cz-focus cursor-pointer text-cyan-300 underline-offset-2 hover:underline"
                  >
                    Retry
                  </button>
                </span>
              )}
            </div>
          ) : people.length === 0 ? (
            <p className="grid h-40 place-items-center text-xs text-zinc-500">{EMPTY_COPY[kind]}</p>
          ) : (
            <ul>
              {people.map((person) => (
                <li
                  key={person.username}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.04]"
                >
                  <Link
                    href={`/u/${person.username}`}
                    onClick={onClose}
                    className="cz-focus flex min-w-0 flex-1 items-center gap-3 rounded-lg"
                  >
                    <Avatar
                      username={person.username}
                      displayName={person.displayName}
                      avatarUrl={person.avatarUrl}
                      className="h-10 w-10 shrink-0 text-sm"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">
                        {person.displayName}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-zinc-400">
                        {formatDeveloperHandle(person.username, person.handleExtension)}
                      </span>
                    </span>
                  </Link>
                  {person.isViewer ? (
                    <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">
                      You
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={pendingUser === person.username}
                      onClick={() => void toggleRowFollow(person)}
                      className={`cz-focus h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition disabled:opacity-60 ${
                        person.isFollowing
                          ? "border border-white/25 bg-white/10 text-white hover:border-rose-400/50 hover:text-rose-200"
                          : "bg-white text-black hover:bg-zinc-200"
                      }`}
                    >
                      {person.isFollowing ? "Following" : "Follow"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div ref={sentinelRef} aria-hidden className="h-px" />
          {isFetchingNextPage && (
            <div className="grid place-items-center py-3 text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
