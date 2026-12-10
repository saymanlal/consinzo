"use client";

import React, { useState } from "react";
import { Check, Copy, KeyRound, Lock } from "lucide-react";

/**
 * Private owner-only panel displaying Credential ID and Canonical Credential URL with one-click copy.
 * Rendered strictly when the authenticated session matches the certificate holder.
 */
export function CredentialOwnerCard({
  credentialId,
  credentialUrl,
}: {
  credentialId: string;
  credentialUrl: string;
}) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  async function copyValue(value: string, which: "id" | "url") {
    try {
      await navigator.clipboard.writeText(value);
      if (which === "id") {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 1800);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
      }
    } catch {
      /* ignore restricted clipboard */
    }
  }

  return (
    <div className="cz-cert-chrome rounded-xl border border-zinc-200 bg-white p-5 space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
          <KeyRound className="h-4 w-4 text-blue-700" />
          Credential Verification Details
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
          <Lock className="h-3 w-3" />
          Visible to owner only
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Credential ID
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-zinc-950 truncate">
              {credentialId}
            </code>
            <button
              type="button"
              onClick={() => copyValue(credentialId, "id")}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer"
            >
              {copiedId ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy ID
                </>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Credential URL
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <code className="font-mono text-xs text-zinc-800 truncate">{credentialUrl}</code>
            <button
              type="button"
              onClick={() => copyValue(credentialUrl, "url")}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy URL
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

