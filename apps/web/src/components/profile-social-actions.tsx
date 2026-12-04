"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Loader2, Share2, UserCheck, UserPlus } from "lucide-react";
import { ShareDialog } from "@/components/share-dialog";
import type { ShareSubject } from "@/lib/share";
import type { ProfileReactionKind } from "@/lib/store";

const REACTION_UI: Array<{ kind: ProfileReactionKind; emoji: string; label: string }> = [
  { kind: "heart", emoji: "❤️", label: "Love" },
  { kind: "fire", emoji: "🔥", label: "Fire" },
  { kind: "rocket", emoji: "🚀", label: "Shipped" },
  { kind: "shield", emoji: "🛡️", label: "Security" },
  { kind: "bolt", emoji: "⚡", label: "Cracked" },
];

interface SocialApiResponse {
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  reactions: {
    counts: Record<ProfileReactionKind, number>;
    total: number;
    viewerReactions: ProfileReactionKind[];
  };
}

export function ProfileSocialActions({
  username,
  subject,
  initialFollowersCount,
  initialFollowingCount,
  initialReactionCounts,
  isSelf = false,
}: {
  username: string;
  subject: ShareSubject;
  initialFollowersCount: number;
  initialFollowingCount: number;
  initialReactionCounts: Record<ProfileReactionKind, number>;
  isSelf?: boolean;
}) {
  const router = useRouter();
  const [followersCount, setFollowersCount] = useState(initialFollowersCount);
  const [followingCount, setFollowingCount] = useState(initialFollowingCount);
  const [isFollowing, setIsFollowing] = useState(false);
  const [reactionCounts, setReactionCounts] =
    useState<Record<ProfileReactionKind, number>>(initialReactionCounts);
  const [viewerReactions, setViewerReactions] = useState<ProfileReactionKind[]>([]);
  const [viewerUsername, setViewerUsername] = useState<string | null>(null);
  const [followLoading, setFollowLoading] = useState(false);
  const [pendingReaction, setPendingReaction] = useState<ProfileReactionKind | null>(null);
  const [shareMode, setShareMode] = useState<"post" | "card" | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const [socialRes, meRes] = await Promise.all([
          fetch(`/api/v1/profiles/${encodeURIComponent(username)}/reactions`),
          isSelf ? Promise.resolve(null) : fetch("/api/v1/auth/me"),
        ]);
        if (socialRes.ok && !cancelled) {
          const s = (await socialRes.json()) as SocialApiResponse;
          setFollowersCount(s.followersCount);
          setFollowingCount(s.followingCount);
          setIsFollowing(s.isFollowing);
          setReactionCounts(s.reactions.counts);
          setViewerReactions(s.reactions.viewerReactions ?? []);
        }
        if (meRes && meRes.ok && !cancelled) {
          const m = (await meRes.json()) as { user: { username: string } | null };
          setViewerUsername(m.user?.username ?? null);
        }
      } catch {
        /* ignore offline hydration failure */
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [username, isSelf]);

  const ownerView = isSelf || viewerUsername === username;

  async function toggleFollow() {
    if (ownerView) return;
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/v1/profiles/${encodeURIComponent(username)}/follow`, {
        method: "POST",
      });
      if (res.status === 401) {
        router.push(`/auth?redirect=${encodeURIComponent(`/u/${username}`)}`);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as SocialApiResponse;
      setFollowersCount(data.followersCount);
      setFollowingCount(data.followingCount);
      setIsFollowing(data.isFollowing);
    } finally {
      setFollowLoading(false);
    }
  }

  async function toggleReaction(kind: ProfileReactionKind) {
    setPendingReaction(kind);
    try {
      const res = await fetch(`/api/v1/profiles/${encodeURIComponent(username)}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: kind }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as SocialApiResponse;
      setReactionCounts(data.reactions.counts);
      setViewerReactions(data.reactions.viewerReactions ?? []);
    } finally {
      setPendingReaction(null);
    }
  }

  const totalReactions = Object.values(reactionCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="mt-4 space-y-3">
      {/* Row 1: Following/Followers Metrics + Separate Follow, Share Profile Post, and Share Profile Card Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span>
            <strong className="font-mono text-sm text-white">{followingCount}</strong>{" "}
            <span className="text-zinc-400">Following</span>
          </span>
          <span>
            <strong className="font-mono text-sm text-white">{followersCount}</strong>{" "}
            <span className="text-zinc-400">Followers</span>
          </span>
          <span>
            <strong className="font-mono text-sm text-white">{totalReactions}</strong>{" "}
            <span className="text-zinc-400">Reactions</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!ownerView && (
            <button
              type="button"
              disabled={followLoading}
              onClick={toggleFollow}
              className={`cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                isFollowing
                  ? "border border-white/25 bg-white/10 text-white hover:border-rose-400/50 hover:text-rose-200"
                  : "bg-white text-black hover:bg-zinc-200"
              }`}
            >
              {followLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isFollowing ? (
                <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              <span>{isFollowing ? "Following" : "Follow"}</span>
            </button>
          )}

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
        </div>
      </div>

      {/* Row 2: 5 Interactive Public Emoji Reactions */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {REACTION_UI.map((item) => {
          const active = viewerReactions.includes(item.kind);
          const count = reactionCounts[item.kind] ?? 0;
          return (
            <button
              key={item.kind}
              type="button"
              disabled={pendingReaction === item.kind}
              aria-pressed={active}
              title={`React with ${item.label}`}
              onClick={() => toggleReaction(item.kind)}
              className={`cz-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? "border-cyan-400/60 bg-cyan-400/15 text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <span aria-hidden>{item.emoji}</span>
              <span className="font-mono text-[11px]">{count}</span>
            </button>
          );
        })}
      </div>

      {shareMode && (
        <ShareDialog
          subject={subject}
          initialMode={shareMode}
          onClose={() => setShareMode(null)}
        />
      )}
    </div>
  );
}
