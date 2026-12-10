"use client";

import React, { useState } from "react";
import { Check, Download, Link2, Printer, Share2 } from "lucide-react";

/** Save, print and share controls for a certificate page. */
export function CertificateActions({
  url,
  imageUrl,
  fileName,
  title,
  text,
  showCopyLink = true,
}: {
  url: string;
  imageUrl: string;
  fileName: string;
  title: string;
  text: string;
  showCopyLink?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the address bar still has the link */
    }
  }

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* closed without sharing */
      }
    }
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => window.print()} className="cz-mini cz-mini-solid cursor-pointer">
        <Printer className="h-3.5 w-3.5" />
        Save as PDF / Print
      </button>
      <a href={imageUrl} download={fileName} className="cz-mini cz-mini-ghost">
        <Download className="h-3.5 w-3.5" />
        Download image
      </a>
      {showCopyLink && (
        <button type="button" onClick={copyLink} className="cz-mini cz-mini-ghost cursor-pointer">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
          {copied ? "Link copied" : "Copy link"}
        </button>
      )}
      <button type="button" onClick={share} className="cz-mini cz-mini-ghost cursor-pointer">
        <Share2 className="h-3.5 w-3.5" />
        Share
      </button>
    </div>
  );
}
