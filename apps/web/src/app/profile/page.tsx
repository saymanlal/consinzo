"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Check,
  ExternalLink,
  Fingerprint,
  Flame,
  Github,
  Globe,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Pencil,
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { Button, Input, Textarea } from "@consinzo/ui";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { Container, DarkBand } from "@/components/marketing/blocks";
import { ProfileSocialActions } from "@/components/profile-social-actions";
import { ThemeSelector } from "@/components/theme-selector";
import { WalletCard } from "@/components/wallet-card";
import type { ProfileReactionKind } from "@/lib/store";
import {
  AVATAR_CATEGORY_LABELS,
  AVATAR_PRESETS,
  getAvatarPreset,
  isValidAvatarValue,
  MAX_CUSTOM_PHOTO_LENGTH,
  type AvatarCategory,
} from "@/lib/avatars";
import {
  getHandleExtensionMeta,
  HANDLE_EXTENSIONS,
} from "@/lib/handle-extensions";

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
  } | null;
  achievements?: Array<{ achievementId: string; awardedAt: string }>;
  streak?: { currentDays: number; longestDays: number };
  social?: {
    followersCount: number;
    followingCount: number;
    reactions: {
      counts: Record<ProfileReactionKind, number>;
      total: number;
    };
  };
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

function normalizeSocialUrl(raw: string, base: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("@")) return `${base}/${trimmed.slice(1)}`;
  return `${base}/${trimmed}`;
}

async function compressAvatarFile(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
    throw new Error("Upload a PNG, JPG, or WebP image.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = objectUrl;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = Math.max(0, Math.floor((img.naturalWidth - side) / 2));
    const sy = Math.max(0, Math.floor((img.naturalHeight - side) / 2));
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    for (const mime of ["image/webp", "image/jpeg"]) {
      for (const quality of [0.88, 0.72, 0.54]) {
        const dataUrl = canvas.toDataURL(mime, quality);
        if (dataUrl.startsWith(`data:${mime};base64,`) && dataUrl.length <= MAX_CUSTOM_PHOTO_LENGTH) {
          return dataUrl;
        }
      }
    }
    throw new Error("Compressed photo still exceeds limit. Try a simpler image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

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

  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<"badges" | "account">("badges");
  const [avatarCategory, setAvatarCategory] = useState<"all" | AvatarCategory>("all");

  const [displayName, setDisplayName] = useState("");
  const [handleExtension, setHandleExtension] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [xUrl, setXUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("edit") === "1") setIsEditing(true);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName ?? "");
      setHandleExtension(user.handleExtension ?? "");
      setBio(user.bio ?? "");
      setCity(user.city ?? "");
      setCountry(user.country ?? "");
      setGithubUrl(user.githubUrl ?? "");
      setWebsiteUrl(user.websiteUrl ?? "");
      setXUrl(user.xUrl ?? "");
      setLinkedinUrl(user.linkedinUrl ?? "");
      setAvatarUrl(user.avatarUrl ?? "");
      setCustomUrlInput(user.avatarUrl?.startsWith("https://") ? user.avatarUrl : "");
    }
  }, [user?.username]);

  async function saveAvatarValue(nextAvatar: string, label: string) {
    setAvatarStatus(null);
    if (!isValidAvatarValue(nextAvatar)) {
      setAvatarStatus({
        ok: false,
        text: "Use an HTTPS image URL, PNG/JPG/WebP upload, or curated preset.",
      });
      return;
    }
    setAvatarUrl(nextAvatar);
    try {
      const res = await fetch("/api/v1/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: nextAvatar }),
      });
      if (res.ok) {
        setAvatarStatus({ ok: true, text: label });
        await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      } else {
        setAvatarStatus({ ok: false, text: "Could not update avatar." });
      }
    } catch {
      setAvatarStatus({ ok: false, text: "Network error while saving avatar." });
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarStatus(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      await saveAvatarValue(dataUrl, "Custom photo updated.");
      setShowUrlBox(false);
    } catch (err) {
      setAvatarStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to process image.",
      });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const normalizedX = xUrl.trim() ? normalizeSocialUrl(xUrl, "https://x.com") : "";
      const res = await fetch("/api/v1/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          handleExtension,
          bio: bio.trim(),
          city: city.trim(),
          country: country.trim(),
          githubUrl: githubUrl.trim(),
          websiteUrl: websiteUrl.trim(),
          xUrl: normalizedX,
          linkedinUrl: linkedinUrl.trim(),
          avatarUrl,
        }),
      });
      if (res.ok) {
        setXUrl(normalizedX);
        setStatus({ ok: true, text: "Profile updated." });
        setIsEditing(false);
        await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      } else {
        setStatus({
          ok: false,
          text: "Could not save. Check that all social/website URLs start with https://.",
        });
      }
    } catch {
      setStatus({ ok: false, text: "Network error. Try again." });
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return <div className="py-24 text-center text-sm text-zinc-500">Loading your profile…</div>;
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

  const isCustomPhoto =
    avatarUrl.startsWith("data:image/") || avatarUrl.startsWith("https://");
  const locationPreview = [city, country].filter(Boolean).join(", ");
  const extMeta = getHandleExtensionMeta(handleExtension);
  const preset = getAvatarPreset(avatarUrl);
  const bannerA = preset ? preset.accent : "#22d3ee";
  const bannerB = preset ? preset.secondary : "#8b5cf6";
  const filteredAvatars =
    avatarCategory === "all"
      ? AVATAR_PRESETS
      : AVATAR_PRESETS.filter((p) => p.category === avatarCategory);

  return (
    <DarkBand aurora={false}>
      <div className="mx-auto min-h-screen max-w-4xl border-x border-white/10 bg-[#09090B]">
        {/* X-style top sticky bar with Public Link + Top-Right Pencil Edit Trigger */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-white sm:text-lg">
              {displayName || user.displayName}
            </h1>
            <p className="font-mono text-[11px] text-zinc-400">
              {user.challengesCompleted} verified builds · {user.totalPoints.toLocaleString("en-US")}{" "}
              pts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/u/${user.username}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white"
            >
              <span>Public Portfolio</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              aria-label={isEditing ? "Close profile editor" : "Edit profile"}
              title={isEditing ? "Close editor" : "Edit profile, avatar & handle extension"}
              className={`cz-focus grid h-8 w-8 cursor-pointer place-items-center rounded-full border transition ${
                isEditing
                  ? "border-cyan-400 bg-cyan-400/20 text-white"
                  : "border-white/15 bg-white/5 text-zinc-200 hover:border-cyan-400/50 hover:text-white"
              }`}
            >
              {isEditing ? <X className="h-4 w-4" /> : <Pencil className="h-3.5 w-3.5" />}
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
              onClick={() => setIsEditing(true)}
              title="Change Web3/developer avatar or photo"
              className="group relative z-10 -mt-12 w-fit cursor-pointer rounded-2xl bg-[#09090B] p-1 ring-4 ring-[#09090B] focus:outline-none focus:ring-cyan-400/70 sm:-mt-14"
            >
              <Avatar
                username={user.username}
                displayName={displayName || user.displayName}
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
              {displayName || user.displayName}
            </h2>
            <p className="font-mono text-sm text-zinc-400">
              @{user.username}
              {extMeta ? <span className="font-semibold text-cyan-300">{extMeta.ext}</span> : null}
            </p>
          </div>

          {bio ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-200">{bio}</p>
          ) : (
            <p className="mt-3 text-xs text-zinc-500">
              Use the pencil icon at the top-right to add your bio, city/country, social links,
              handle extension, or custom avatar.
            </p>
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
                {data?.achievements?.length ?? 0}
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
            isSelf
            subject={{
              displayName: displayName || user.displayName,
              username: user.username,
              totalPoints: user.totalPoints,
              challengesCompleted: user.challengesCompleted,
              securityMissionsCompleted: user.securityMissionsCompleted,
              badgeCount: data?.achievements?.length ?? 0,
              streakDays: data?.streak?.currentDays ?? 0,
            }}
            initialFollowersCount={data?.social?.followersCount ?? 0}
            initialFollowingCount={data?.social?.followingCount ?? 0}
            initialReactionCounts={
              data?.social?.reactions?.counts ?? {
                heart: 0,
                fire: 0,
                rocket: 0,
                shield: 0,
                bolt: 0,
              }
            }
          />

          {status && !isEditing && (
            <p
              role="status"
              className={`mt-4 border px-3 py-2 text-xs font-medium ${
                status.ok
                  ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-400/30 bg-rose-500/10 text-rose-200"
              }`}
            >
              {status.text}
            </p>
          )}
        </div>

        {/* Inline Edit Drawer / Studio opened cleanly via Top-Right Pencil */}
        {isEditing && (
          <div id="edit-profile" className="border-y border-white/15 bg-zinc-950/90 p-5 sm:p-6">
            <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              {/* Web3 & Developer Avatar Studio */}
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-cyan-300" />
                    Web3 &amp; Developer Avatars ({AVATAR_PRESETS.length}) + Custom Photo
                  </h3>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {AVATAR_CATEGORY_LABELS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setAvatarCategory(cat.id)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        avatarCategory === cat.id
                          ? "border-cyan-400 bg-cyan-400/20 text-white"
                          : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {filteredAvatars.map((p) => {
                    const selected = avatarUrl === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => void saveAvatarValue(p.id, `Applied "${p.label}".`)}
                        className={`group relative flex cursor-pointer flex-col items-center rounded-xl border p-2 text-center transition ${
                          selected
                            ? "border-cyan-400 bg-white/[0.06] ring-1 ring-cyan-400/50"
                            : "border-white/10 bg-white/[0.02] hover:border-white/30"
                        }`}
                      >
                        <Avatar
                          username={user.username}
                          displayName={displayName || user.displayName}
                          avatarUrl={p.id}
                          className="h-12 w-12 text-xs transition group-hover:scale-105"
                        />
                        <span className="mt-1.5 w-full truncate text-[10px] font-semibold text-zinc-100">
                          {p.label}
                        </span>
                        <span className="w-full truncate text-[9px] text-zinc-500">{p.vibe}</span>
                        {selected && (
                          <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-cyan-400 text-zinc-950">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/30 hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlBox((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/30 hover:text-white"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {isCustomPhoto && avatarUrl.startsWith("https://") ? "Edit URL" : "Image URL"}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => void saveAvatarValue("", "Reset to initial monogram.")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/30 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                </div>

                {showUrlBox && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Input
                      type="url"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      placeholder="https://avatars.githubusercontent.com/u/..."
                      className="h-9 flex-1 border-white/15 bg-black/50 text-xs text-white"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        void saveAvatarValue(customUrlInput.trim(), "Custom photo URL applied.")
                      }
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Apply
                    </Button>
                  </div>
                )}

                {avatarStatus && (
                  <p
                    role="status"
                    className={`mt-2 text-xs font-medium ${
                      avatarStatus.ok ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {avatarStatus.text}
                  </p>
                )}
              </div>

              {/* Profile Fields + Web3 Username Extensions */}
              <form onSubmit={handleSave} className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="text-sm font-semibold text-white">
                    Profile Details &amp; Handle Extension
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="cursor-pointer text-zinc-400 hover:text-white"
                  >
                    Done
                  </button>
                </div>

                <label className="block font-medium text-zinc-300">
                  Display name
                  <Input
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 border-white/15 bg-black/50 text-white"
                  />
                </label>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-zinc-300">Username Extension</span>
                    <span className="font-mono text-[11px] font-semibold text-cyan-300">
                      @{user.username}
                      {handleExtension}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {HANDLE_EXTENSIONS.map((item) => {
                      const active = handleExtension === item.ext;
                      return (
                        <button
                          key={item.ext || "none"}
                          type="button"
                          title={item.ecosystem}
                          onClick={() => setHandleExtension(item.ext)}
                          className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition ${
                            active
                              ? "border-cyan-400 bg-cyan-400/20 text-white"
                              : "border-white/15 bg-white/[0.03] text-zinc-400 hover:border-white/30 hover:text-zinc-200"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block font-medium text-zinc-300">
                  Bio
                  <Textarea
                    rows={3}
                    maxLength={400}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Smart contract security researcher and DeFi protocol engineer…"
                    className="mt-1 border-white/15 bg-black/50 text-white"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block font-medium text-zinc-300">
                    City
                    <Input
                      maxLength={80}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru, SF, Zurich"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                  <label className="block font-medium text-zinc-300">
                    Country
                    <Input
                      maxLength={80}
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="India, USA, Switzerland"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block font-medium text-zinc-300">
                    GitHub URL
                    <Input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                  <label className="block font-medium text-zinc-300">
                    LinkedIn URL
                    <Input
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block font-medium text-zinc-300">
                    X / Twitter URL or @handle
                    <Input
                      value={xUrl}
                      onChange={(e) => setXUrl(e.target.value)}
                      placeholder="https://x.com/handle or @handle"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                  <label className="block font-medium text-zinc-300">
                    Personal Website
                    <Input
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://example.dev"
                      className="mt-1 border-white/15 bg-black/50 text-white"
                    />
                  </label>
                </div>

                {status && (
                  <p
                    role="status"
                    className={`font-medium ${status.ok ? "text-emerald-300" : "text-rose-300"}`}
                  >
                    {status.text}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : "Save Changes"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="cursor-pointer rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* X-style Segmented Profile Tabs */}
        <div className="flex border-y border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab("badges")}
            className={`relative flex-1 cursor-pointer py-3 text-center text-xs font-semibold transition ${
              activeTab === "badges"
                ? "text-white after:absolute after:bottom-0 after:left-1/4 after:right-1/4 after:h-0.5 after:rounded-full after:bg-cyan-400"
                : "text-zinc-500 hover:bg-white/[0.03] hover:text-zinc-200"
            }`}
          >
            Badges ({data?.achievements?.length ?? 0})
          </button>
          <button
            type="button"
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
                displayName: displayName || user.displayName,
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
    </DarkBand>
  );
}
