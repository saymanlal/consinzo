"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Linkedin, Mail, MessageCircle, Send, Share2, Twitter, X } from "lucide-react";

/** Clipboard API first; a hidden field and the legacy copy command where it is unavailable. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

/**
 * Shares a profile's link and nothing else: copy it, hand it to the device's own share sheet,
 * or open it in a network's share page. No post text is drafted here.
 */
export function ShareProfileSheet({
  username,
  displayName,
  onClose,
}: {
  username: string;
  displayName: string;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!mounted) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mounted, onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!mounted) return null;

  const url = `${window.location.origin}/u/${username}`;
  const title = `${displayName} on CONSINZO`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);

  const networks = [
    { label: "X", icon: Twitter, href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    {
      label: "LinkedIn",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    },
    { label: "WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${t}%20${u}` },
    { label: "Telegram", icon: Send, href: `https://t.me/share/url?url=${u}&text=${t}` },
    { label: "Email", icon: Mail, href: `mailto:?subject=${t}&body=${u}` },
  ];

  async function copy() {
    const ok = await copyText(url);
    setCopied(ok);
    setCopyFailed(!ok);
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {
      /* dismissed */
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-profile-title"
        className="cz-pf-sheet w-full max-w-md rounded-t-2xl p-5 sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="share-profile-title" className="text-base font-semibold text-white">
              Share this profile
            </h2>
            <p className="mt-0.5 truncate text-xs text-zinc-400">
              {displayName} · @{username}
            </p>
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

        <div className="mt-5 flex items-stretch gap-2">
          <p
            className="min-w-0 flex-1 truncate rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 font-mono text-xs text-zinc-300"
            title={url}
          >
            {url}
          </p>
          <button
            type="button"
            onClick={() => void copy()}
            className={`cz-focus inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition ${
              copied ? "bg-emerald-500/15 text-emerald-200" : "bg-white text-black hover:bg-zinc-200"
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
          </button>
        </div>
        {copyFailed && (
          <p role="alert" className="mt-2 text-[11px] text-amber-300">
            Could not copy automatically. Select the link above and copy it.
          </p>
        )}

        <p className="mt-5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Share on
        </p>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {networks.map((n) => (
            <a
              key={n.label}
              href={n.href}
              target="_blank"
              rel="noopener noreferrer"
              className="cz-focus flex flex-col items-center gap-1.5 rounded-lg border border-white/10 px-1 py-3 text-[11px] text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.04] hover:text-white"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </a>
          ))}
        </div>

        {canNativeShare && (
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="cz-focus mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2.5 text-xs font-medium text-zinc-100 transition hover:border-white/30 hover:bg-white/[0.04]"
          >
            <Share2 className="h-3.5 w-3.5" />
            More apps on this device
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
