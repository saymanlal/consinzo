"use client";

import React from "react";
import { useI18n } from "@/i18n/client";
import { getDifficultyMeta } from "@/lib/difficulty";

export function DifficultyBadge({
  difficulty,
  surface = "light",
  className = "",
}: {
  difficulty: string;
  surface?: "light" | "dark";
  className?: string;
}) {
  const { tx } = useI18n();
  const meta = getDifficultyMeta(difficulty);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-2 pr-2.5 text-xs font-medium ${
        surface === "dark" ? meta.dark : meta.light
      } ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
      {tx(`common.difficulty.${meta.id}`, undefined, meta.label)}
    </span>
  );
}
