"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Flame,
  Heart,
  Image as ImageIcon,
  Loader2,
  Rocket,
  Share2,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ShareProfileSheet } from "@/components/profile/share-profile-sheet";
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

/** Same reaction ids the API stores; drawn as line icons with a plain label. */
const REACTION_UI: Array<{ kind: ProfileReactionKind; icon: LucideIcon; label: string }> = [
  { kind: "heart", icon: Heart, label: "Respect" },
  { kind: "fire", icon: Flame, label: "On a streak" },
  { kind: "rocket", icon: Rocket, label: "Ships" },
  { kind: "shield", icon: ShieldCheck, label: "Secure" },
  { kind: "bolt", icon: Zap, label: "Sharp" },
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
 * Follow button, follower / following counters (which open the lists), the single-choice
 * reaction row, and share actions for a profile. "Share profile" hands out the link (copy,
 * device share sheet, networks); the owner also gets "Profile card", which opens the card image.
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
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState<"link" | "card" | null>(null);
  const closeSharing = useCallback(() => setSharing(null), []);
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

  const counterButton =
    "cz-focus cursor-pointer rounded text-left transition hover:text-white hover:underline underline-offset-4";

  return (
    <div className="mt-5 space-y-4">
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
              className={state.isFollowing ? "cz-pf-btn" : "cz-pf-btn cz-pf-btn-solid"}
            >
              {followBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : state.isFollowing ? (
                <UserCheck className="h-3.5 w-3.5" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              <span>{state.isFollowing ? "Following" : "Follow"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSharing("link")}
            title="Copy this profile's link or send it to an app"
            className="cz-pf-btn"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share profile</span>
          </button>

          {state.viewer.isSelf && (
            <button
              type="button"
              onClick={() => setSharing("card")}
              title="Preview and download your profile card image"
              className="cz-pf-btn"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Profile card</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5" role="group" aria-label="Reactions">
        {REACTION_UI.map((item) => {
          const active = state.reactions.viewerReactions.includes(item.kind);
          const own = state.viewer.isSelf;
          const count = state.reactions.counts[item.kind];
          return (
            <button
              key={item.kind}
              type="button"
              disabled={own}
              aria-pressed={active}
              aria-label={`${item.label}: ${count}`}
              title={
                own
                  ? `"${item.label}" reactions you received`
                  : active
                    ? `Remove your "${item.label}" reaction`
                    : `React with "${item.label}"`
              }
              onClick={() => void toggleReaction(item.kind)}
              className="cz-pf-react"
              data-active={active || undefined}
            >
              <item.icon className="h-3.5 w-3.5" strokeWidth={active ? 2.25 : 1.75} />
              <span>{item.label}</span>
              <span className="cz-pf-react-count">{count.toLocaleString("en-US")}</span>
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

      {sharing === "link" && (
        <ShareProfileSheet
          username={username}
          displayName={subject.displayName}
          onClose={closeSharing}
        />
      )}

      {sharing === "card" && <ShareDialog subject={subject} cardOnly onClose={closeSharing} />}
    </div>
  );
}
