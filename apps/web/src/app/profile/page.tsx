"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Check,
  ExternalLink,
  Fingerprint,
  Link2,
  Mail,
  RotateCcw,
  Smartphone,
  Sparkles,
  Upload,
  Wallet,
} from "lucide-react";
import { Button, Card, Input, Textarea } from "@consinzo/ui";
import { Avatar } from "@/components/avatar";
import { BadgeShowcase } from "@/components/badge-showcase";
import { Container, DarkBand } from "@/components/marketing/blocks";
import { ThemeSelector } from "@/components/theme-selector";
import { WalletCard } from "@/components/wallet-card";
import {
  AVATAR_PRESETS,
  isValidAvatarValue,
  MAX_CUSTOM_PHOTO_LENGTH,
} from "@/lib/avatars";

interface MeData {
  user: {
    username: string;
    displayName: string;
    email: string;
    phone: string | null;
    walletAddress: string | null;
    authProvider: string;
    totalPoints: number;
    challengesCompleted: number;
    securityMissionsCompleted: number;
    bio: string;
    githubUrl: string;
    websiteUrl: string;
    avatarUrl?: string;
  } | null;
  achievements?: Array<{ achievementId: string; awardedAt: string }>;
  streak?: { currentDays: number; longestDays: number };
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

/** Center-crops and compresses a user photo to a crisp 256x256 WebP/JPEG data URL. */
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

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName ?? "");
      setBio(user.bio ?? "");
      setGithubUrl(user.githubUrl ?? "");
      setWebsiteUrl(user.websiteUrl ?? "");
      setAvatarUrl(user.avatarUrl ?? "");
      setCustomUrlInput(
        user.avatarUrl?.startsWith("https://") ? user.avatarUrl : ""
      );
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
      const res = await fetch("/api/v1/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio, githubUrl, websiteUrl, avatarUrl }),
      });
      if (res.ok) {
        setStatus({ ok: true, text: "Profile saved." });
        await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      } else {
        setStatus({ ok: false, text: "Could not save. Check that links start with https://." });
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
            Sign in to see your badges, share them, and manage your portfolio links.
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

  return (
    <>
      <DarkBand>
        <Container className="py-10 sm:py-14">
          <header className="flex flex-wrap items-center gap-5">
            <Avatar
              username={user.username}
              displayName={user.displayName}
              avatarUrl={avatarUrl}
            />
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {user.displayName}
              </h1>
              <p className="mt-1 font-mono text-xs text-zinc-500">@{user.username}</p>
            </div>
            <Link href={`/u/${user.username}`} className="cz-btn cz-btn-ghost px-3 py-2 text-xs">
              View public portfolio
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </header>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Verified score", value: user.totalPoints.toLocaleString("en-US") },
              { label: "Challenges passed", value: user.challengesCompleted },
              { label: "Security missions", value: user.securityMissionsCompleted },
              { label: "Badges", value: data?.achievements?.length ?? 0 },
            ].map((s) => (
              <div key={s.label} className="cz-card p-4">
                <dt className="text-xs text-zinc-500">{s.label}</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold text-white">{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <BadgeShowcase
              profile={{
                username: user.username,
                displayName: user.displayName,
                totalPoints: user.totalPoints,
                challengesCompleted: user.challengesCompleted,
                securityMissionsCompleted: user.securityMissionsCompleted,
                streakDays: data?.streak?.currentDays ?? 0,
              }}
              earned={data?.achievements ?? []}
            />
          </div>
        </Container>
      </DarkBand>

      <div className="mx-auto grid max-w-[1200px] gap-6 px-5 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div className="flex items-center gap-4">
                <Avatar
                  username={user.username}
                  displayName={user.displayName}
                  avatarUrl={avatarUrl}
                  className="h-16 w-16 text-xl"
                />
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-950">
                    <Sparkles className="h-4 w-4 text-cyan-600" />
                    Aesthetic Avatars &amp; Custom Photo
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Choose a curated engineering artwork or upload your own photo. Updates
                    immediately across your portfolio and dashboard.
                  </p>
                </div>
              </div>
            </div>

            {/* Curated Aesthetic Presets Grid */}
            <div className="mt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Curated Aesthetic Gallery ({AVATAR_PRESETS.length})
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarUrl === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void saveAvatarValue(preset.id, `Selected "${preset.label}".`)}
                      className={`group relative flex cursor-pointer flex-col items-center rounded-xl border p-2 text-center transition ${
                        selected
                          ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/30"
                          : "border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50"
                      }`}
                    >
                      <Avatar
                        username={user.username}
                        displayName={user.displayName}
                        avatarUrl={preset.id}
                        className="h-12 w-12 text-sm transition group-hover:scale-105"
                      />
                      <span className="mt-1.5 w-full truncate text-[10px] font-semibold text-zinc-800">
                        {preset.label}
                      </span>
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-blue-600 text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Photo Upload + URL + Monogram Reset */}
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4 text-xs">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Custom Photo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowUrlBox((v) => !v)}
              >
                <Link2 className="h-3.5 w-3.5" />
                {isCustomPhoto && avatarUrl.startsWith("https://") ? "Edit Photo URL" : "Use Image URL"}
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void saveAvatarValue("", "Reset to initial monogram.")}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Default Monogram
                </Button>
              )}
            </div>

            {showUrlBox && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://avatars.githubusercontent.com/u/..."
                  className="h-9 flex-1 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    void saveAvatarValue(customUrlInput.trim(), "Custom photo URL applied.")
                  }
                >
                  <Camera className="h-3.5 w-3.5" />
                  Apply URL
                </Button>
              </div>
            )}

            {avatarStatus && (
              <p
                role="status"
                className={`mt-2.5 text-xs font-medium ${
                  avatarStatus.ok ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {avatarStatus.text}
              </p>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-sm font-semibold text-zinc-950">Public details</h2>
            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <label className="block font-medium text-zinc-700">
                Display name
                <Input
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block font-medium text-zinc-700">
                Bio
                <Textarea
                  rows={3}
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Smart contract security researcher and DeFi protocol engineer…"
                  className="mt-1"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block font-medium text-zinc-700">
                  GitHub URL
                  <Input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="mt-1"
                  />
                </label>
                <label className="block font-medium text-zinc-700">
                  Website
                  <Input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.dev"
                    className="mt-1"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save profile"}
                </Button>
                {status && (
                  <span
                    role="status"
                    className={`font-medium ${status.ok ? "text-emerald-700" : "text-red-700"}`}
                  >
                    {status.text}
                  </span>
                )}
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-sm font-semibold text-zinc-950">Appearance</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Choose Light, Dark, or follow your system preference across the engineering workspace.
            </p>
            <div className="mt-3">
              <ThemeSelector variant="labeled" />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Fingerprint className="h-4 w-4 text-blue-700" />
              Sign-in
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Account created with: {PROVIDER_LABEL[user.authProvider] ?? user.authProvider}. These
              details are private and never shown on your public portfolio.
            </p>
            <ul className="mt-3 space-y-2 text-xs">
              {identities.map((i) => (
                <li
                  key={i.label}
                  className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2"
                >
                  <i.icon className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span className="text-zinc-500">{i.label}</span>
                  <span className="ml-auto truncate font-mono text-zinc-900">{i.value}</span>
                </li>
              ))}
            </ul>
          </Card>
          {user.walletAddress && <WalletCard address={user.walletAddress} />}
        </div>
      </div>
    </>
  );
}
