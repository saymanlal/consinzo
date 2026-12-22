"use client";

import { ActivityHeatmap } from "@/components/activity-heatmap";
import type { ActivityCalendar } from "@/lib/activity";
import React, { useEffect, useState } from "react";
import Link from "@/i18n/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Eye,
  Fingerprint,
  Flame,
  Github,
  Globe,
  Linkedin,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Settings,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { Container, DarkBand } from "@/components/marketing/blocks";
import { AvatarPickerDialog } from "@/components/profile/avatar-picker-dialog";
import { ProfileEditDialog } from "@/components/profile/profile-edit-dialog";
import { ProfileSocialActions } from "@/components/profile-social-actions";
import { ThemeSelector } from "@/components/theme-selector";
import { WalletCard } from "@/components/wallet-card";
import { getAvatarPreset } from "@/lib/avatars";
import { getHandleExtensionMeta } from "@/lib/handle-extensions";
import type { ProfilePatch } from "@/lib/profile-client";
import { safeWebUrl } from "@/lib/safe-url";

interface MeData {
  user: {
    username: string;
    handleExtension?: string;
    displayName: string;
    email: string;
    phone: string | null;
    walletAddress: string | null;
    authProvider: string;
    totalPoints: number;
    challengesCompleted: number;
    securityMissionsCompleted: number;
    bio: string;
    city?: string;
    country?: string;
    githubUrl: string;
    websiteUrl: string;
    xUrl?: string;
    linkedinUrl?: string;
    avatarUrl?: string;
    isPrivate?: boolean;
  } | null;
  achievements?: Array<{ achievementId: string; awardedAt: string }>;
  streak?: { currentDays: number; longestDays: number };
  activity?: ActivityCalendar;
}

const PROVIDER_LABEL: Record<string, string> = {
  password: "Email and password",
  wallet: "Wallet signature",
  "email-code": "Email code",
  email: "Email",
  phone: "Phone code",
  google: "Google",
  github: "GitHub",
};

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<MeData>({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      return res.ok ? res.json() : { user: null };
    },
  });
  const user = data?.user ?? null;

  const [editor, setEditor] = useState<"details" | "avatar" | null>(null);
  const [activeTab, setActiveTab] = useState<"badges" | "account">("badges");
  const [notice, setNotice] = useState<string | null>(null);

  // `/profile?edit=1` opens the editor once; the flag is then dropped from the address so a
  // reload or shared link does not reopen it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("edit") !== "1") return;
    setEditor("details");
    params.delete("edit");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  /** Shows the saved values immediately, then reconciles with the server. */
  function applySaved(patch: ProfilePatch, message: string) {
    queryClient.setQueryData<MeData>(["auth-me"], (prev) =>
      prev?.user ? { ...prev, user: { ...prev.user, ...patch } } : prev
    );
    void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    setNotice(message);
  }

  if (isLoading) {
    return (
      <DarkBand aurora={false}>
        <div
          aria-busy="true"
          aria-label="Loading your profile"
          className="mx-auto min-h-screen max-w-4xl animate-pulse border-x border-white/10 bg-[#09090B]"
        >
          <div className="h-14 border-b border-white/10" />
          <div className="h-32 border-b border-white/10 bg-white/[0.03] sm:h-40" />
          <div className="px-5">
            <div className="-mt-12 h-24 w-24 rounded-2xl bg-zinc-800 ring-4 ring-[#09090B]" />
            <div className="mt-4 h-5 w-48 rounded bg-white/10" />
            <div className="mt-2 h-3.5 w-32 rounded bg-white/5" />
            <div className="mt-5 h-3.5 w-full max-w-md rounded bg-white/5" />
          </div>
        </div>
      </DarkBand>
    );
  }

  if (!user) {
    return (
      <DarkBand className="min-h-[60vh]">
        <Container className="py-24 text-center">
          <h1 className="text-3xl font-semibold text-white">Your profile lives here</h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
            Sign in to customize your Web3/developer avatar, set a chain handle extension, and share
            your verified achievements.
          </p>
          <Link href="/auth?next=/profile" className="cz-btn cz-btn-primary mt-8">
            Sign in or create an account
          </Link>
        </Container>
      </DarkBand>
    );
  }

  const identities = [
    user.email ? { icon: Mail, label: "Email", value: user.email } : null,
    user.phone ? { icon: Smartphone, label: "Phone", value: user.phone } : null,
    user.walletAddress
      ? {
          icon: Wallet,
          label: "Wallet",
          value: `${user.walletAddress.slice(0, 6)}…${user.walletAddress.slice(-4)}`,
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  const displayName = user.displayName;
  const avatarUrl = user.avatarUrl ?? "";
  const bio = user.bio ?? "";
  const githubUrl = safeWebUrl(user.githubUrl);
  const linkedinUrl = safeWebUrl(user.linkedinUrl);
  const xUrl = safeWebUrl(user.xUrl);
  const websiteUrl = safeWebUrl(user.websiteUrl);
  const locationPreview = [user.city, user.country].filter(Boolean).join(", ");
  const extMeta = getHandleExtensionMeta(user.handleExtension ?? "");
  const preset = getAvatarPreset(avatarUrl);
  const bannerA = preset ? preset.accent : "#22d3ee";
  const bannerB = preset ? preset.secondary : "#8b5cf6";
  const badgeCount = data?.achievements?.length ?? 0;

  return (
    <DarkBand aurora={false}>
      <div className="mx-auto min-h-screen max-w-4xl border-x border-white/10 bg-[#09090B]">
        {/* X-style top sticky bar with Public Link + Top-Right Pencil Edit Trigger */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-white sm:text-lg">
              {displayName}
            </h1>
            <p className="font-mono text-[11px] text-zinc-400">
              {user.challengesCompleted} verified builds · {user.totalPoints.toLocaleString("en-US")}{" "}
              pts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/u/${user.username}`}
              title="See your profile the way visitors do"
              className="cz-focus inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View as visitor</span>
            </Link>
            <button
              type="button"
              onClick={() => setEditor("details")}
              className="cz-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit profile
            </button>
          </div>
        </div>

        {/* Atmospheric Banner */}
        <div
          className="relative h-32 border-b border-white/10 sm:h-40"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 25%, ${bannerA}38, transparent 52%), radial-gradient(circle at 82% 75%, ${bannerB}38, transparent 52%), linear-gradient(135deg, #111118 0%, #09090c 100%)`,
          }}
        >
          <div
            aria-hidden
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />
        </div>

        {/* Overlapping Avatar + Identity Section */}
        <div className="px-4 pb-6 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <button
              type="button"
              onClick={() => setEditor("avatar")}
              aria-label="Change avatar"
              title="Change avatar"
              className="group relative z-10 -mt-12 w-fit cursor-pointer rounded-2xl bg-[#09090B] p-1 ring-4 ring-[#09090B] focus:outline-none focus:ring-cyan-400/70 sm:-mt-14"
            >
              <Avatar
                username={user.username}
                displayName={displayName}
                avatarUrl={avatarUrl}
                className="h-24 w-24 text-2xl transition group-hover:brightness-110 sm:h-28 sm:w-28"
              />
              <span className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full border border-white/25 bg-zinc-950/90 text-zinc-200 shadow-lg transition group-hover:border-cyan-400 group-hover:text-cyan-300">
                <Pencil className="h-3 w-3" />
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:pt-3">
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:border-white/30 hover:text-white"
                >
                  <Github className="h-3.5 w-3.5" /> GitHub
                </a>
              )}
              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:border-white/30 hover:text-white"
                >
                  <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                </a>
              )}
              {xUrl && (
                <a
                  href={xUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:border-white/30 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> X
                </a>
              )}
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:border-white/30 hover:text-white"
                >
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              )}
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:border-white/30 hover:text-white"
              >
                <Settings className="h-3.5 w-3.5" /> Settings
              </Link>
            </div>
          </div>

          {/* Display Name & Username with extension ONLY on username */}
          <div className="mt-3">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {displayName}
            </h2>
            <p className="font-mono text-sm text-zinc-400">
              @{user.username}
              {extMeta ? <span className="font-semibold text-cyan-300">{extMeta.ext}</span> : null}
            </p>
            {user.isPrivate && (
              <Link
                href="/settings"
                className="cz-focus mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[11px] font-medium text-amber-100 transition hover:border-amber-300/60"
              >
                <Lock className="h-3 w-3" />
                Private profile: only you can see it
              </Link>
            )}
          </div>

          {bio ? (
            <p className="mt-3 max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-zinc-200">
              {bio}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setEditor("details")}
              className="cz-focus mt-3 cursor-pointer text-xs text-zinc-400 underline-offset-4 transition hover:text-white hover:underline"
            >
              Add a bio, location and links
            </button>
          )}

          {locationPreview && (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              {locationPreview}
            </p>
          )}

          {/* X-style inline metrics strip */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span>
              <strong className="font-mono text-sm text-white">
                {user.totalPoints.toLocaleString("en-US")}
              </strong>{" "}
              <span className="text-zinc-400">Verified Points</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">{user.challengesCompleted}</strong>{" "}
              <span className="text-zinc-400">Challenges</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">
                {user.securityMissionsCompleted}
              </strong>{" "}
              <span className="text-zinc-400">Audits</span>
            </span>
            <span>
              <strong className="font-mono text-sm text-white">
                {badgeCount}
              </strong>{" "}
              <span className="text-zinc-400">Badges</span>
            </span>
            {(data?.streak?.currentDays ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                <strong className="font-mono text-sm">{data?.streak?.currentDays}d</strong>{" "}
                <span className="text-zinc-400">Streak</span>
              </span>
            )}
          </div>

          <ProfileSocialActions
            username={user.username}
            subject={{
              displayName,
              username: user.username,
              totalPoints: user.totalPoints,
              challengesCompleted: user.challengesCompleted,
              securityMissionsCompleted: user.securityMissionsCompleted,
              badgeCount,
              streakDays: data?.streak?.currentDays ?? 0,
            }}
          />

          {notice && (
            <p
              role="status"
              className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"
            >
              {notice}
            </p>
          )}
        </div>

        <ActivityHeatmap
          activity={data?.activity}
          streak={data?.streak}
          owner
          className="border-t border-white/10"
        />

        {/* X-style Segmented Profile Tabs */}
        <div role="tablist" aria-label="Profile sections" className="flex border-y border-white/10">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "badges"}
            onClick={() => setActiveTab("badges")}
            className={`relative flex-1 cursor-pointer py-3 text-center text-xs font-semibold transition ${
              activeTab === "badges"
                ? "text-white after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-cyan-400"
                : "text-zinc-500 hover:bg-white/[0.03] hover:text-zinc-200"
            }`}
          >
            Badges ({badgeCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "account"}
            onClick={() => setActiveTab("account")}
            className={`relative flex-1 cursor-pointer py-3 text-center text-xs font-semibold transition ${
              activeTab === "account"
                ? "text-white after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-cyan-400"
                : "text-zinc-500 hover:bg-white/[0.03] hover:text-zinc-200"
            }`}
          >
            Appearance &amp; Identities
          </button>
        </div>

        {activeTab === "badges" ? (
          <div id="badges-section" className="px-5 py-7">
            <BadgeShowcase
              profile={{
                username: user.username,
                displayName,
                totalPoints: user.totalPoints,
                challengesCompleted: user.challengesCompleted,
                securityMissionsCompleted: user.securityMissionsCompleted,
                streakDays: data?.streak?.currentDays ?? 0,
              }}
              earned={data?.achievements ?? []}
            />
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            <div className="p-6">
              <h2 className="text-sm font-semibold text-white">Appearance</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Choose Light, Dark, or System appearance. Manage connected accounts and languages in{" "}
                <Link href="/settings" className="text-cyan-300 hover:underline">
                  Settings
                </Link>
                .
              </p>
              <div className="mt-3">
                <ThemeSelector variant="labeled" />
              </div>
            </div>

            <div className="p-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Fingerprint className="h-4 w-4 text-cyan-300" />
                Sign-in Identities
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Created via {PROVIDER_LABEL[user.authProvider] ?? user.authProvider}. Private and
                hidden from public profiles.
              </p>
              <ul className="mt-3 divide-y divide-white/10 border border-white/10 text-xs">
                {identities.map((i) => (
                  <li key={i.label} className="flex items-center gap-2 px-3.5 py-2.5">
                    <i.icon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="text-zinc-400">{i.label}</span>
                    <span className="ml-auto truncate font-mono text-white">{i.value}</span>
                  </li>
                ))}
              </ul>
              {user.walletAddress && (
                <div className="mt-4">
                  <WalletCard address={user.walletAddress} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {editor === "details" && (
        <ProfileEditDialog
          profile={{
            username: user.username,
            displayName,
            handleExtension: user.handleExtension ?? "",
            bio,
            city: user.city ?? "",
            country: user.country ?? "",
            githubUrl: user.githubUrl ?? "",
            websiteUrl: user.websiteUrl ?? "",
            xUrl: user.xUrl ?? "",
            linkedinUrl: user.linkedinUrl ?? "",
          }}
          onSaved={(patch) => applySaved(patch, "Profile updated.")}
          onClose={() => setEditor(null)}
        />
      )}
      {editor === "avatar" && (
        <AvatarPickerDialog
          username={user.username}
          displayName={displayName}
          currentAvatar={avatarUrl}
          onSaved={(next) => applySaved({ avatarUrl: next }, "Avatar updated.")}
          onClose={() => setEditor(null)}
        />
      )}
    </DarkBand>
  );
}
