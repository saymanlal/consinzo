"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Camera,
  Check,
  ExternalLink,
  Fingerprint,
  Link2,
  Mail,
  MapPin,
  Pencil,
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

/** Normalizes `@handle` or bare handles into canonical HTTPS URLs when a user omits `https://`. */
function normalizeSocialUrl(raw: string, base: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("@")) return `${base}/${trimmed.slice(1)}`;
  return `${base}/${trimmed}`;
}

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
    if (user) {
      setDisplayName(user.displayName ?? "");
      setBio(user.bio ?? "");
      setCity(user.city ?? "");
      setCountry(user.country ?? "");
      setGithubUrl(user.githubUrl ?? "");
      setWebsiteUrl(user.websiteUrl ?? "");
      setXUrl(user.xUrl ?? "");
      setLinkedinUrl(user.linkedinUrl ?? "");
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
      const normalizedX = xUrl.trim() ? normalizeSocialUrl(xUrl, "https://x.com") : "";
      const res = await fetch("/api/v1/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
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
        setStatus({ ok: true, text: "Profile, location, social links, and avatar saved." });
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
            Sign in to customize your avatar, bio, location, social links, and 3D badges.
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

  return (
    <>
      {/* Compact Dark Profile Hero */}
      <DarkBand>
        <Container className="py-8 sm:py-10">
          <header className="flex flex-wrap items-start gap-5">
            <Avatar
              username={user.username}
              displayName={displayName || user.displayName}
              avatarUrl={avatarUrl}
              className="h-20 w-20 sm:h-24 sm:w-24 text-2xl"
            />
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {displayName || user.displayName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-zinc-400">
                <span>@{user.username}</span>
                {locationPreview && (
                  <span className="inline-flex items-center gap-1 font-sans text-zinc-300">
                    <MapPin className="h-3.5 w-3.5 text-cyan-300" />
                    {locationPreview}
                  </span>
                )}
              </div>
              {bio && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-300">{bio}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="#edit-profile" className="cz-btn cz-btn-primary px-3.5 py-2 text-xs">
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile &amp; Photo
              </a>
              <a href="#badges-section" className="cz-btn cz-btn-ghost px-3 py-2 text-xs">
                <Award className="h-3.5 w-3.5" />
                3D Badges ({data?.achievements?.length ?? 0})
              </a>
              <Link href={`/u/${user.username}`} className="cz-btn cz-btn-ghost px-3 py-2 text-xs">
                Public Portfolio
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </header>

          <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
        </Container>
      </DarkBand>

      {/* Primary Profile Editor + Avatar Studio immediately visible */}
      <div
        id="edit-profile"
        className="mx-auto grid max-w-[1200px] gap-6 px-5 py-10 sm:px-6 lg:grid-cols-[1.25fr_0.75fr]"
      >
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div className="flex items-center gap-4">
                <Avatar
                  username={user.username}
                  displayName={displayName || user.displayName}
                  avatarUrl={avatarUrl}
                  className="h-16 w-16 text-xl"
                />
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-950">
                    <Sparkles className="h-4 w-4 text-cyan-600" />
                    Aesthetic Avatars &amp; Custom Photo
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Choose a curated engineering artwork or upload your own photo. Updates your
                    navbar, dashboard, and public social portfolio.
                  </p>
                </div>
              </div>
            </div>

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
                        displayName={displayName || user.displayName}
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
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-950">
                Edit Public Bio, Location &amp; Social Profile
              </h2>
              <span className="font-mono text-[11px] text-zinc-400">Shown on /u/{user.username}</span>
            </div>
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
                  City
                  <Input
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru, San Francisco, Zurich"
                    className="mt-1"
                  />
                </label>
                <label className="block font-medium text-zinc-700">
                  Country
                  <Input
                    maxLength={80}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. India, United States, Switzerland"
                    className="mt-1"
                  />
                </label>
              </div>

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
                  LinkedIn URL
                  <Input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/username"
                    className="mt-1"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block font-medium text-zinc-700">
                  X / Twitter URL or @handle
                  <Input
                    value={xUrl}
                    onChange={(e) => setXUrl(e.target.value)}
                    placeholder="https://x.com/username or @username"
                    className="mt-1"
                  />
                </label>
                <label className="block font-medium text-zinc-700">
                  Personal Website
                  <Input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.dev"
                    className="mt-1"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save Profile Changes"}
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
              Sign-in Identities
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

      {/* 3D Achievement Vault Showcase */}
      <div id="badges-section">
        <DarkBand>
          <Container className="py-10 sm:py-12">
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
          </Container>
        </DarkBand>
      </div>
    </>
  );
}
