"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Image as ImageIcon, Loader2, Share2, UserCheck, UserPlus } from "lucide-react";
import { ProfileConnectionsDialog } from "@/components/profile-connections-dialog";
import { ShareDialog } from "@/components/share-dialog";
import type { ShareSubject } from "@/lib/share";
import type { ConnectionKind, ProfileSocialGraph } from "@/lib/social";
import {
  fetchSocialState,
  requestFollow,
  requestReaction,
  socialKey,
  SocialApiError,
  type SocialState,
} from "@/lib/social-client";
import type { ProfileReactionKind } from "@/lib/store";

const REACTION_UI: Array<{ kind: ProfileReactionKind; emoji: string; label: string }> = [
  { kind: "heart", emoji: "❤️", label: "Love" },
  { kind: "fire", emoji: "🔥", label: "Fire" },
  { kind: "rocket", emoji: "🚀", label: "Shipped" },
  { kind: "shield", emoji: "🛡️", label: "Security" },
  { kind: "bolt", emoji: "⚡", label: "Cracked" },
];

const LIVE_REFRESH_MS = 20_000;

/** Clipboard API first; a hidden field and the legacy copy command where it is unavailable. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

const EMPTY_STATE: SocialState = {
  followersCount: 0,
  followingCount: 0,
  isFollowing: false,
  reactions: {
    counts: { heart: 0, fire: 0, rocket: 0, shield: 0, bolt: 0 },
    total: 0,
    viewerReactions: [],
  },
  viewer: { isAuthenticated: false, isSelf: false },
};

/**
 * Follow button, follower / following counters (which open the lists), the single-choice
 * reaction row, and share actions for a profile. Visitors get a share-link button; the owner
 * gets the post and profile-card composers.
 *
 * When the page already resolved the social state on the server it passes `initialState`
 * and nothing is fetched on mount. Follow and reaction clicks update the UI immediately and
 * roll back if the server rejects the change.
 */
export function ProfileSocialActions({
  username,
  subject,
  initialState,
}: {
  username: string;
  subject: ShareSubject;
  initialState?: SocialState;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const key = socialKey(username);

  const { data } = useQuery({
    queryKey: key,
    queryFn: () => fetchSocialState(username),
    initialData: initialState,
    // Keep counters live while the tab is in view; each poll is a constant-time read.
    refetchInterval: LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
  const state = data ?? EMPTY_STATE;
  const ready = Boolean(data);

  const [followBusy, setFollowBusy] = useState(false);
  const [reactionBusy, setReactionBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareMode, setShareMode] = useState<"post" | "card" | null>(null);
  const [listKind, setListKind] = useState<ConnectionKind | null>(null);
  const closeList = useCallback(() => setListKind(null), []);

  /** Applies an optimistic change, then swaps in the server's answer or rolls back. */
  async function mutate(
    optimistic: (prev: SocialState) => SocialState,
    send: () => Promise<ProfileSocialGraph>
  ) {
    await queryClient.cancelQueries({ queryKey: key });
    const previous = queryClient.getQueryData<SocialState>(key) ?? state;
    queryClient.setQueryData<SocialState>(key, optimistic(previous));
    setError(null);
    try {
      const graph = await send();
      queryClient.setQueryData<SocialState>(key, (current) => ({
        ...graph,
        viewer: (current ?? previous).viewer,
      }));
    } catch (err) {
      queryClient.setQueryData<SocialState>(key, previous);
      setError(err instanceof SocialApiError ? err.message : "Something went wrong. Try again.");
    }
  }

  async function toggleFollow() {
    if (!ready || state.viewer.isSelf || followBusy) return;
    if (!state.viewer.isAuthenticated) {
      router.push(`/auth?next=${encodeURIComponent(`/u/${username}`)}`);
      return;
    }
    const follow = !state.isFollowing;
    setFollowBusy(true);
    await mutate(
      (prev) => ({
        ...prev,
        isFollowing: follow,
        followersCount: Math.max(0, prev.followersCount + (follow ? 1 : -1)),
      }),
      () => requestFollow(username, follow)
    );
    setFollowBusy(false);
  }

  /** One reaction per visitor: picking another kind moves it, picking the same one clears it. */
  async function toggleReaction(kind: ProfileReactionKind) {
    if (!ready || state.viewer.isSelf || reactionBusy) return;
    const active = !state.reactions.viewerReactions.includes(kind);
    setReactionBusy(true);
    await mutate(
      (prev) => {
        const counts = { ...prev.reactions.counts };
        for (const held of prev.reactions.viewerReactions) {
          counts[held] = Math.max(0, counts[held] - 1);
        }
        if (active) counts[kind] += 1;
        return {
          ...prev,
          reactions: {
            counts,
            total: Object.values(counts).reduce((a, b) => a + b, 0),
            viewerReactions: active ? [kind] : [],
          },
        };
      },
      () => requestReaction(username, kind, active)
    );
    setReactionBusy(false);
  }

  useEffect(() => {
    if (!linkCopied) return;
    const timer = window.setTimeout(() => setLinkCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [linkCopied]);

  /** Hands the profile link to the device share sheet where there is one, else copies it. */
  async function shareLink() {
    const url = `${window.location.origin}/u/${username}`;
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${subject.displayName} on CONSINZO`, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    if (await copyText(url)) setLinkCopied(true);
    else setError(`Could not copy automatically. The link is ${url}`);
  }

  const counterButton =
    "cz-focus cursor-pointer rounded text-left transition hover:text-white hover:underline underline-offset-4";

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <button type="button" onClick={() => setListKind("following")} className={counterButton}>
            <strong className="font-mono text-sm text-white">
              {state.followingCount.toLocaleString("en-US")}
            </strong>{" "}
            <span className="text-zinc-400">Following</span>
          </button>
          <button type="button" onClick={() => setListKind("followers")} className={counterButton}>
            <strong className="font-mono text-sm text-white">
              {state.followersCount.toLocaleString("en-US")}
            </strong>{" "}
            <span className="text-zinc-400">
              {state.followersCount === 1 ? "Follower" : "Followers"}
            </span>
          </button>
          <span>
            <strong className="font-mono text-sm text-white">
              {state.reactions.total.toLocaleString("en-US")}
            </strong>{" "}
            <span className="text-zinc-400">Reactions</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ready && !state.viewer.isSelf && (
            <button
              type="button"
              disabled={followBusy}
              aria-pressed={state.isFollowing}
              onClick={() => void toggleFollow()}
              className={`cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                state.isFollowing
                  ? "border border-white/25 bg-white/10 text-white hover:border-rose-400/50 hover:text-rose-200"
                  : "bg-white text-black hover:bg-zinc-200"
              }`}
            >
              {followBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : state.isFollowing ? (
                <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              <span>{state.isFollowing ? "Following" : "Follow"}</span>
            </button>
          )}

          {ready && !state.viewer.isSelf && (
            <button
              type="button"
              onClick={() => void shareLink()}
              aria-label="Share profile link"
              title="Share or copy this profile's link"
              className={`cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition ${
                linkCopied
                  ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-200"
                  : "border-white/15 bg-white/5 text-zinc-100 hover:border-white/35 hover:bg-white/10"
              }`}
            >
              {linkCopied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-cyan-300" />
              )}
              <span aria-live="polite">{linkCopied ? "Link copied" : "Share"}</span>
            </button>
          )}

          {state.viewer.isSelf && (
            <>
          <button
            type="button"
            onClick={() => setShareMode("post")}
            className="cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-zinc-100 transition hover:border-white/35 hover:bg-white/10"
          >
            <Share2 className="h-3.5 w-3.5 text-cyan-300" />
            <span>Share Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setShareMode("card")}
            className="cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3.5 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-400/25"
          >
            <ImageIcon className="h-3.5 w-3.5 text-cyan-300" />
            <span>Profile Card</span>
          </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {REACTION_UI.map((item) => {
          const active = state.reactions.viewerReactions.includes(item.kind);
          const own = state.viewer.isSelf;
          return (
            <button
              key={item.kind}
              type="button"
              disabled={own}
              aria-pressed={active}
              aria-label={`${item.label}: ${state.reactions.counts[item.kind]}`}
              title={
                own
                  ? `${item.label} reactions you received`
                  : active
                    ? `Remove your ${item.label} reaction`
                    : `React with ${item.label}`
              }
              onClick={() => void toggleReaction(item.kind)}
              className={`cz-focus inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                own
                  ? "cursor-default border-white/10 bg-white/[0.03] text-zinc-300"
                  : active
                    ? "cursor-pointer border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]"
                    : "cursor-pointer border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <span aria-hidden>{item.emoji}</span>
              <span className="font-mono text-[11px]">
                {state.reactions.counts[item.kind].toLocaleString("en-US")}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      {listKind && (
        <ProfileConnectionsDialog
          username={username}
          initialKind={listKind}
          counts={{ followers: state.followersCount, following: state.followingCount }}
          viewerIsAuthenticated={state.viewer.isAuthenticated}
          onClose={closeList}
        />
      )}

      {shareMode && (
        <ShareDialog subject={subject} initialMode={shareMode} onClose={() => setShareMode(null)} />
      )}
    </div>
  );
}
