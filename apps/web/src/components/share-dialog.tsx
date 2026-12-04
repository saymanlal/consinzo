"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, Image as ImageIcon, Link2, Share2, X } from "lucide-react";
import { AchievementMedal } from "@/components/achievement-badge";
import {
  buildCaption,
  buildRedditBody,
  buildShareTitle,
  CAPTION_TONES,
  SHARE_PLATFORMS,
  type CaptionTone,
  type SharePlatformId,
  type ShareSubject,
} from "@/lib/share";

/**
 * Share sheet with live attachable PNG badge card + non-AI marketing drafts.
 * Supports X, LinkedIn, Instagram, Reddit, Farcaster, Bluesky, Threads, Lens, Telegram, WhatsApp.
 */
export function ShareDialog({
  subject,
  badgeId,
  onClose,
}: {
  subject: ShareSubject;
  badgeId?: string;
  onClose: () => void;
}) {
  const [platformId, setPlatformId] = useState<SharePlatformId>("linkedin");
  const [tone, setTone] = useState<CaptionTone>("proud");
  const [imageFormat, setImageFormat] = useState<"landscape" | "square">("landscape");
  const [edited, setEdited] = useState<string | null>(null);
  const [redditTitleEdited, setRedditTitleEdited] = useState<string | null>(null);
  const [redditBodyEdited, setRedditBodyEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState<"caption" | "link" | "image" | "reddit-body" | null>(null);
  const [sharingNative, setSharingNative] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [imageCopyError, setImageCopyError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const url = useMemo(() => {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return `${origin}/u/${subject.username}${badgeId ? `?badge=${encodeURIComponent(badgeId)}` : ""}`;
  }, [subject.username, badgeId]);

  const badgeImagePath = useMemo(() => {
    const qs = new URLSearchParams({
      username: subject.username,
      format: imageFormat,
    });
    if (badgeId) qs.set("badge", badgeId);
    return `/api/v1/badges/image?${qs.toString()}`;
  }, [subject.username, badgeId, imageFormat]);

  const platform = SHARE_PLATFORMS.find((p) => p.id === platformId)!;
  const draft = useMemo(
    () => buildCaption(subject, platformId, tone, url),
    [subject, platformId, tone, url]
  );
  const caption = edited ?? draft;
  const defaultTitle = useMemo(() => buildShareTitle(subject), [subject]);
  const defaultRedditBody = useMemo(() => buildRedditBody(subject, url), [subject, url]);
  const title = redditTitleEdited ?? defaultTitle;
  const redditBody = redditBodyEdited ?? defaultRedditBody;

  const used = caption.length + (platformId === "x" ? 23 : url.length + 1);
  const over = used > platform.limit;

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    setEdited(null);
    setImageFormat(platform.defaultImageFormat);
  }, [platformId, tone, platform.defaultImageFormat]);

  function markCopied(kind: "caption" | "link" | "image" | "reddit-body") {
    setCopied(kind);
    setTimeout(() => setCopied(null), 2200);
  }

  async function copyText(kind: "caption" | "link" | "reddit-body") {
    const textToCopy =
      kind === "caption"
        ? platformId === "instagram"
          ? caption
          : `${caption}\n\n${url}`
        : kind === "reddit-body"
          ? redditBody
          : url;
    try {
      await navigator.clipboard.writeText(textToCopy);
      markCopied(kind);
    } catch {
      /* clipboard blocked: text remains selectable */
    }
  }

  async function copyBadgeImage() {
    setImageCopyError(null);
    try {
      const res = await fetch(badgeImagePath);
      const blob = await res.blob();
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        setImageCopyError("Browser clipboard image API unavailable. Use Download PNG instead.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
      markCopied("image");
    } catch {
      setImageCopyError("Could not copy image directly. Click Download PNG to attach it.");
    }
  }

  async function shareWithAttachedImage() {
    if (!canNativeShare) return;
    setSharingNative(true);
    try {
      const text = platformId === "reddit" ? redditBody : caption;
      const res = await fetch(badgeImagePath);
      const blob = await res.blob();
      const file = new File([blob], `consinzo-${badgeId || "profile"}-${subject.username}.png`, {
        type: "image/png",
      });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ title, text: `${text}\n\n${url}`, url, files: [file] });
      } else {
        await navigator.share({ title, text, url });
      }
    } catch {
      /* user canceled or OS denied */
    } finally {
      setSharingNative(false);
    }
  }

  const pill = (active: boolean) =>
    `cz-focus shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
      active
        ? "border-cyan-400/60 bg-cyan-400/15 text-white"
        : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="cz-dark max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-white/10 p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {badgeId ? <AchievementMedal id={badgeId} size="sm" /> : null}
            <div className="min-w-0">
              <h2 id="share-title" className="truncate text-base font-semibold text-white">
                {subject.badge ? `Draft & Attach “${subject.badge.title}”` : "Share Verified Profile"}
              </h2>
              <p className="text-xs text-zinc-400">
                Attach the generated PNG card + copy free-tier safe, non-AI caption with Unicode
                bold headings.
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cz-focus grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Network Selector */}
        <div role="group" aria-label="Network" className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {SHARE_PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === platformId}
              onClick={() => setPlatformId(p.id)}
              className={pill(p.id === platformId)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Attachable Badge Card Image Preview */}
        <div className="mt-4 rounded-xl border border-white/15 bg-black/50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-200">
              <ImageIcon className="h-3.5 w-3.5 text-cyan-300" />
              <span>Attached Badge Image</span>
              <span className="font-mono text-[10px] text-zinc-400">· {platform.mediaHint}</span>
            </div>
            <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setImageFormat("landscape")}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
                  imageFormat === "landscape" ? "bg-white/15 text-white" : "text-zinc-400"
                }`}
              >
                1200×630 Wide
              </button>
              <button
                type="button"
                onClick={() => setImageFormat("square")}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
                  imageFormat === "square" ? "bg-white/15 text-white" : "text-zinc-400"
                }`}
              >
                1080×1080 Square
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-hidden rounded-lg border border-white/10 bg-zinc-950">
            <img
              src={badgeImagePath}
              alt="Generated CONSINZO badge card for social attachment"
              className={`max-h-52 w-auto object-contain ${
                imageFormat === "square" ? "aspect-square" : "aspect-[1200/630]"
              }`}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyBadgeImage}
              className="cz-btn cz-btn-ghost px-3 py-1.5 text-xs"
            >
              {copied === "image" ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === "image" ? "PNG Copied to Clipboard" : "Copy PNG to Paste"}
            </button>
            <a
              href={`${badgeImagePath}&download=1`}
              download={`consinzo-${badgeId || "profile"}-${subject.username}.png`}
              className="cz-btn cz-btn-ghost px-3 py-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Download Badge PNG
            </a>
            {imageCopyError && <span className="text-[11px] text-amber-300">{imageCopyError}</span>}
          </div>
        </div>

        {/* Network Draft Editor */}
        {platformId === "reddit" ? (
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-medium text-zinc-300">
              Reddit Post Title (max 300 chars)
              <input
                type="text"
                value={title}
                onChange={(e) => setRedditTitleEdited(e.target.value)}
                maxLength={300}
                className="cz-focus mt-1.5 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-cyan-400/60"
              />
            </label>
            <label className="block text-xs font-medium text-zinc-300">
              Reddit Post Body / Technical Comment (Unicode bold heading, zero dashes or **)
              <textarea
                value={redditBody}
                onChange={(e) => setRedditBodyEdited(e.target.value)}
                rows={5}
                className="cz-focus mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-black/40 p-3 text-sm leading-relaxed text-white focus:border-cyan-400/60"
              />
            </label>
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>{title.length} / 300 title chars · Download PNG for Reddit Image Post</span>
              <button
                type="button"
                onClick={() => copyText("reddit-body")}
                className="cursor-pointer font-medium text-cyan-300 hover:underline"
              >
                {copied === "reddit-body" ? "Body Copied" : "Copy Reddit Body"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div role="group" aria-label="Tone" className="mt-4 flex flex-wrap gap-1.5">
              {CAPTION_TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={t.id === tone}
                  onClick={() => setTone(t.id)}
                  className={pill(t.id === tone)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="mt-3 block text-xs font-medium text-zinc-300">
              Drafted {platform.label} Caption
              <textarea
                value={caption}
                onChange={(e) => setEdited(e.target.value)}
                rows={7}
                className="cz-focus mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-black/40 p-3 text-sm leading-relaxed text-white focus:border-cyan-400/60"
              />
            </label>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className={over ? "text-rose-300" : "text-zinc-400"}>
                {used} / {platform.limit} free-tier chars (incl. link)
                {over ? ". Trim slightly before posting" : " · Unicode bold heading · No -- · No **"}
              </span>
              {edited !== null && (
                <button
                  type="button"
                  onClick={() => setEdited(null)}
                  className="cursor-pointer text-cyan-300 hover:underline"
                >
                  Reset draft
                </button>
              )}
            </div>
            {platformId === "instagram" && (
              <p className="mt-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Instagram does not pre-fill captions from web links: click{" "}
                <strong>Copy caption</strong> + <strong>Download Badge PNG</strong> (1080×1080),
                then upload both directly in Instagram.
              </p>
            )}
          </>
        )}

        <p className="mt-3 flex items-center gap-2 truncate rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-[11px] text-zinc-400">
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{url}</span>
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <a
            href={platform.compose(caption, url, title)}
            target="_blank"
            rel="noopener noreferrer"
            className="cz-btn cz-btn-primary sm:col-span-2"
          >
            <ExternalLink className="h-4 w-4" />
            Open {platform.label} Composer
          </a>
          <button
            type="button"
            onClick={() => copyText("caption")}
            className="cz-btn cz-btn-ghost text-xs"
          >
            {copied === "caption" ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === "caption"
              ? "Copied Draft"
              : platformId === "instagram"
                ? "Copy Caption"
                : "Copy Caption + Link"}
          </button>
          <button
            type="button"
            onClick={() => copyText("link")}
            className="cz-btn cz-btn-ghost text-xs"
          >
            {copied === "link" ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Link2 className="h-3.5 w-3.5" />}
            {copied === "link" ? "Copied Link" : "Copy Verified Link"}
          </button>
          {canNativeShare && (
            <button
              type="button"
              disabled={sharingNative}
              onClick={shareWithAttachedImage}
              className="cz-btn cz-btn-ghost text-xs sm:col-span-2"
            >
              <Share2 className="h-3.5 w-3.5 text-cyan-300" />
              {sharingNative ? "Preparing PNG Attachment…" : "Share via Device Apps (with PNG Image Attached)"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
