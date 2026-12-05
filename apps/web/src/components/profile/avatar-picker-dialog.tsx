"use client";

import React, { useRef, useState } from "react";
import { Check, ImageUp, Link2, Loader2, RotateCcw } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Modal } from "@/components/modal";
import { compressAvatarFile, probeImageUrl } from "@/lib/avatar-upload";
import {
  AVATAR_CATEGORY_LABELS,
  AVATAR_PRESETS,
  getAvatarPreset,
  isValidAvatarValue,
  type AvatarCategory,
} from "@/lib/avatars";
import { ProfileSaveError, saveProfile } from "@/lib/profile-client";

/**
 * Floating avatar chooser: pick one of the built-in avatars, upload a picture, or paste an
 * image link. Nothing is saved until "Save avatar".
 */
export function AvatarPickerDialog({
  username,
  displayName,
  currentAvatar,
  onSaved,
  onClose,
}: {
  username: string;
  displayName: string;
  currentAvatar: string;
  onSaved: (avatarUrl: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(currentAvatar);
  const [category, setCategory] = useState<"all" | AvatarCategory>("all");
  const [urlInput, setUrlInput] = useState(
    currentAvatar.startsWith("https://") ? currentAvatar : ""
  );
  const [busy, setBusy] = useState<"upload" | "url" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const draftPreset = getAvatarPreset(draft);
  const dirty = draft !== currentAvatar;
  const visible =
    category === "all" ? AVATAR_PRESETS : AVATAR_PRESETS.filter((p) => p.category === category);
  const draftLabel = draftPreset
    ? `${draftPreset.label} · ${draftPreset.vibe}`
    : draft.startsWith("data:image/")
      ? "Your uploaded picture"
      : draft.startsWith("https://")
        ? "Picture from a link"
        : "Initials (no picture)";

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setBusy("upload");
    try {
      setDraft(await compressAvatarFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that image.");
    } finally {
      setBusy(null);
    }
  }

  async function applyUrl() {
    const url = urlInput.trim();
    setError(null);
    if (!url.startsWith("https://") || !isValidAvatarValue(url)) {
      setError("Paste a direct image link that starts with https://");
      return;
    }
    setBusy("url");
    try {
      await probeImageUrl(url);
      setDraft(url);
    } catch {
      setError("That link did not load as an image. Use a direct link to a PNG, JPG or WebP.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setError(null);
    setBusy("save");
    try {
      await saveProfile({ avatarUrl: draft });
      onSaved(draft);
      onClose();
    } catch (err) {
      setError(err instanceof ProfileSaveError ? err.message : "Could not save your avatar.");
      setBusy(null);
    }
  }

  return (
    <Modal
      title="Choose your avatar"
      description={`${AVATAR_PRESETS.length} built-in avatars, or use your own picture.`}
      onClose={onClose}
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cz-focus cursor-pointer rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!dirty || busy !== null}
            onClick={() => void save()}
            className="cz-focus inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === "save" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save avatar
          </button>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-[200px_1fr]">
        {/* Preview and own-picture options */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 md:flex-col md:items-start">
            <Avatar
              username={username}
              displayName={displayName}
              avatarUrl={draft}
              className="h-24 w-24 text-2xl md:h-40 md:w-40 md:text-4xl"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                {dirty ? "Preview" : "Current"}
              </p>
              <p className="truncate text-xs text-zinc-200">{draftLabel}</p>
            </div>
          </div>

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => fileInputRef.current?.click()}
              className="cz-focus flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-400/20 disabled:opacity-50"
            >
              {busy === "upload" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImageUp className="h-3.5 w-3.5" />
              )}
              Upload a picture
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void applyUrl();
              }}
              className="flex gap-1.5"
            >
              <label className="sr-only" htmlFor="avatar-url">
                Image link
              </label>
              <div className="relative min-w-0 flex-1">
                <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  id="avatar-url"
                  type="url"
                  inputMode="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste image link"
                  className="cz-focus h-9 w-full rounded-lg border border-white/15 bg-black/50 pl-8 pr-2 text-xs text-white placeholder:text-zinc-500"
                />
              </div>
              <button
                type="submit"
                disabled={busy !== null || !urlInput.trim()}
                className="cz-focus inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-3 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy === "url" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Use"}
              </button>
            </form>

            {draft !== "" && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setDraft("");
                }}
                className="cz-focus inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400 transition hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Remove picture and use initials
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}
        </div>

        {/* Built-in avatars */}
        <div className="min-w-0">
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Avatar categories">
            {AVATAR_CATEGORY_LABELS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
                className={`cz-focus shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  category === cat.id
                    ? "border-cyan-400 bg-cyan-400/20 text-white"
                    : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {visible.map((p) => {
              const selected = draftPreset?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={selected}
                  title={`${p.label} · ${p.vibe}`}
                  onClick={() => {
                    setError(null);
                    setDraft(p.id);
                  }}
                  className={`cz-focus group relative flex cursor-pointer flex-col items-center rounded-xl border p-2 text-center transition ${
                    selected
                      ? "border-cyan-400 bg-white/[0.06] ring-1 ring-cyan-400/50"
                      : "border-white/10 bg-white/[0.02] hover:border-white/30"
                  }`}
                >
                  <Avatar
                    username={username}
                    displayName={displayName}
                    avatarUrl={p.id}
                    className="h-16 w-16 text-xs transition group-hover:scale-105"
                  />
                  <span className="mt-1.5 w-full truncate text-[11px] font-semibold text-zinc-100">
                    {p.label}
                  </span>
                  <span className="w-full truncate text-[10px] text-zinc-500">{p.vibe}</span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-cyan-400 text-zinc-950">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
