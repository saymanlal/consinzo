"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  initialMode,
  cardOnly = false,
  onClose,
}: {
  subject: ShareSubject;
  badgeId?: string;
  initialMode?: "post" | "card" | "badge";
  /** Only the profile card image: preview, format, copy, download. No post text is drafted. */
  cardOnly?: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"post" | "card" | "badge">(
    badgeId ? "badge" : cardOnly ? "card" : (initialMode ?? "post")
  );
  const [platformId, setPlatformId] = useState<SharePlatformId>("linkedin");
  const [tone, setTone] = useState<CaptionTone>("proud");
  const [imageFormat, setImageFormat] = useState<"landscape" | "square">("landscape");
  const [edited, setEdited] = useState<string | null>(null);
  const [redditTitleEdited, setRedditTitleEdited] = useState<string | null>(null);
  const [redditBodyEdited, setRedditBodyEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState<"caption" | "link" | "image" | "reddit-body" | null>(null);
  const [sharingNative, setSharingNative] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [imageCopyError, setImageCopyError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const effectiveSubject = useMemo<ShareSubject>(
    () => ({ ...subject, shareKind: badgeId ? "badge" : mode }),
    [subject, badgeId, mode]
  );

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
    () => buildCaption(effectiveSubject, platformId, tone, url),
    [effectiveSubject, platformId, tone, url]
  );
  const caption = edited ?? draft;
  const defaultTitle = useMemo(() => buildShareTitle(effectiveSubject), [effectiveSubject]);
  const defaultRedditBody = useMemo(
    () => buildRedditBody(effectiveSubject, url),
    [effectiveSubject, url]
  );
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
  }, [platformId, tone, mode, platform.defaultImageFormat]);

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
      if (cardOnly) {
        const blob = await (await fetch(badgeImagePath)).blob();
        const file = new File([blob], `consinzo-profile-card-${subject.username}.png`, {
          type: "image/png",
        });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file] });
        }
        return;
      }
      const text = platformId === "reddit" ? redditBody : caption;
      if (mode === "post" && !badgeId) {
        await navigator.share({ title, text, url });
        return;
      }
      const res = await fetch(badgeImagePath);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `consinzo-${badgeId || "profile-card"}-${subject.username}.png`,
        { type: "image/png" }
      );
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

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-white/15 bg-[#0b0c10] p-5 text-zinc-100 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {badgeId ? <AchievementMedal id={badgeId} size="sm" /> : null}
            <div className="min-w-0">
              <h2 id="share-title" className="truncate text-base font-semibold text-white">
                {cardOnly
                  ? "Your profile card"
                  : subject.badge
                  ? `Draft & Attach “${subject.badge.title}”`
                  : mode === "card"
                    ? "Share Collectible Profile Card"
                    : "Share Profile Post"}
              </h2>
              <p className="text-xs text-zinc-400">
                {cardOnly
                  ? "An image of your verified stats. Download it or copy it into any post."
                  : mode === "post" && !badgeId
                  ? "Draft a free-tier safe post linking your verified CONSINZO portfolio."
                  : "Attach the generated PNG card + copy free-tier safe caption with Unicode bold heading."}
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

        {/* Mode Switcher when sharing a Profile (Post Draft vs Collectible Profile Card) */}
        {!badgeId && !cardOnly && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setMode("post")}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                mode === "post"
                  ? "bg-white text-black shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Profile Post Draft
            </button>
            <button
              type="button"
              onClick={() => setMode("card")}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                mode === "card"
                  ? "bg-cyan-400 text-black shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Profile Card Image
            </button>
          </div>
        )}

        {/* Network Selector */}
        {!cardOnly && (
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
        )}

        {/* Attachable Card Image Preview (shown for Badges & Collectible Profile Card mode) */}
        {(badgeId || mode === "card") && (
          <div className="mt-4 rounded-xl border border-white/15 bg-black/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-200">
                <ImageIcon className="h-3.5 w-3.5 text-cyan-300" />
                <span>{badgeId ? "Attached Badge Image" : cardOnly ? "Preview" : "Attached Profile Card"}</span>
                {!cardOnly && (
                  <span className="font-mono text-[10px] text-zinc-400">· {platform.mediaHint}</span>
                )}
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
                alt={badgeId ? "Generated CONSINZO badge card" : "Generated CONSINZO collectible profile card"}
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
                download={`consinzo-${badgeId || "profile-card"}-${subject.username}.png`}
                className="cz-btn cz-btn-ghost px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {badgeId ? "Download Badge PNG" : "Download Profile Card PNG"}
              </a>
              {imageCopyError && <span className="text-[11px] text-amber-300">{imageCopyError}</span>}
            </div>
          </div>
        )}

        {cardOnly && canNativeShare && (
          <button
            type="button"
            disabled={sharingNative}
            onClick={shareWithAttachedImage}
            className="cz-btn cz-btn-ghost mt-3 w-full text-xs"
          >
            <Share2 className="h-3.5 w-3.5" />
            {sharingNative ? "Preparing image…" : "Send the image to an app on this device"}
          </button>
        )}

        {!cardOnly && (
          <>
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
              {sharingNative
                ? mode === "post" && !badgeId
                  ? "Opening Share Sheet…"
                  : "Preparing PNG Attachment…"
                : mode === "post" && !badgeId
                  ? "Share Post Link via Device Apps"
                  : badgeId
                    ? "Share via Device Apps (with Badge PNG)"
                    : "Share via Device Apps (with Profile Card PNG)"}
            </button>
          )}
        </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
