"use client";

import React from "react";
import Link from "@/i18n/link";
import { ArrowRightLeft } from "lucide-react";
import type { LanguageVariantRef } from "@consinzo/challenge-spec";

/**
 * Shows a row of pill buttons linking to the same problem implemented in
 * different contract languages / ecosystems.
 *
 * The current challenge is highlighted; the rest are clickable links.
 */
export function LanguageVariantSwitcher({
  currentSlug,
  variants,
  className = "",
}: {
  currentSlug: string;
  variants: LanguageVariantRef[];
  className?: string;
}) {
  if (!variants || variants.length <= 1) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
        <ArrowRightLeft className="h-3.5 w-3.5" />
        Also in:
      </span>
      {variants.map((v) => {
        const isCurrent = v.slug === currentSlug;
        const label = v.label ?? `${v.language} (${v.ecosystem})`;

        if (isCurrent) {
          return (
            <span
              key={v.slug}
              className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
            >
              {label}
            </span>
          );
        }

        return (
          <Link
            key={v.slug}
            href={`/challenges/${v.slug}`}
            className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-100 transition-colors"
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Dark-theme variant for the IDE workspace bar.
 */
export function LanguageVariantSwitcherDark({
  currentSlug,
  variants,
  className = "",
}: {
  currentSlug: string;
  variants: LanguageVariantRef[];
  className?: string;
}) {
  if (!variants || variants.length <= 1) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400">
        <ArrowRightLeft className="h-3 w-3" />
        Language:
      </span>
      {variants.map((v) => {
        const isCurrent = v.slug === currentSlug;
        const label = v.label ?? `${v.language} (${v.ecosystem})`;

        if (isCurrent) {
          return (
            <span
              key={v.slug}
              className="inline-flex items-center rounded-full border border-blue-700 bg-blue-900/40 px-2 py-0.5 text-[11px] font-medium text-blue-300"
            >
              {label}
            </span>
          );
        }

        return (
          <Link
            key={v.slug}
            href={`/workspace/${v.slug}`}
            className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:border-zinc-500 hover:bg-zinc-700 transition-colors"
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
