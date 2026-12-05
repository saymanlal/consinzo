"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Loader2, Share2, UserCheck, UserPlus } from "lucide-react";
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
 * Follow button, follower / following counters (which open the lists), reactions, and share
 * actions for a profile.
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
  const [busyReactions, setBusyReactions] = useState<ReadonlySet<ProfileReactionKind>>(new Set());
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

  async function toggleReaction(kind: ProfileReactionKind) {
    if (!ready || state.viewer.isSelf || busyReactions.has(kind)) return;
    const active = !state.reactions.viewerReactions.includes(kind);
    const delta = active ? 1 : -1;
    setBusyReactions((prev) => new Set(prev).add(kind));
    await mutate(
      (prev) => ({
        ...prev,
        reactions: {
          counts: {
            ...prev.reactions.counts,
            [kind]: Math.max(0, prev.reactions.counts[kind] + delta),
          },
          total: Math.max(0, prev.reactions.total + delta),
          viewerReactions: active
            ? [...prev.reactions.viewerReactions, kind]
            : prev.reactions.viewerReactions.filter((k) => k !== kind),
        },
      }),
      () => requestReaction(username, kind, active)
    );
    setBusyReactions((prev) => {
      const next = new Set(prev);
      next.delete(kind);
      return next;
    });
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
                    ? `Remove ${item.label}`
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
