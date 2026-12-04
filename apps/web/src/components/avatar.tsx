"use client";

import React, { useId, useState } from "react";
import { AvatarPresetSvg } from "@/components/avatar-svg";
import { getAvatarPreset } from "@/lib/avatars";

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Renders user avatar: custom uploaded/linked photo, Web3/Developer/Security preset SVG,
 * or deterministic gradient monogram fallback.
 */
export function Avatar({
  username,
  displayName,
  avatarUrl,
  className = "h-20 w-20 text-2xl",
}: {
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const uid = useId().replace(/:/g, "");
  const preset = getAvatarPreset(avatarUrl);
  const showCustomImg =
    !preset &&
    !imgError &&
    Boolean(avatarUrl && (avatarUrl.startsWith("https://") || avatarUrl.startsWith("data:image/")));

  if (preset) {
    return (
      <span
        aria-hidden
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl ring-1 ring-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${className}`}
      >
        <AvatarPresetSvg preset={preset} uid={uid} className="h-full w-full" />
      </span>
    );
  }

  if (showCustomImg && avatarUrl) {
    return (
      <span
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${className}`}
      >
        <img
          src={avatarUrl}
          alt={displayName || username}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const h = hash(username);
  const a = h % 360;
  const b = (a + 70 + ((h >> 9) % 80)) % 360;
  const initials =
    displayName
      .replace(/[^\p{L}\p{N} ]/gu, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || username.slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl font-semibold text-white ring-1 ring-white/20 ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${a} 75% 52%), hsl(${b} 80% 42%))` }}
    >
      {initials}
    </span>
  );
}
