"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { useTheme, type ThemePreference } from "@/components/theme-provider";

const OPTIONS: Array<{
  value: ThemePreference;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "light", labelKey: "theme.light", fallback: "Light", icon: Sun },
  { value: "dark", labelKey: "theme.dark", fallback: "Dark", icon: Moon },
  { value: "system", labelKey: "theme.system", fallback: "System", icon: Monitor },
];

export function ThemeSelector({
  variant = "compact",
}: {
  variant?: "compact" | "labeled";
}) {
  const { preference, setPreference, isMarketingHome } = useTheme();
  const { t } = useI18n();

  // Never render a theme toggle on the public homepage
  if (isMarketingHome) return null;

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className={
        variant === "compact"
          ? "inline-flex items-center rounded-md border border-white/15 bg-white/5 p-0.5"
          : "inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
      }
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.value;
        const label = t(opt.labelKey, opt.fallback);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPreference(opt.value)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={
              variant === "compact"
                ? `cz-focus inline-flex items-center justify-center rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 shadow-xs"
                      : "text-zinc-400 hover:text-white"
                  }`
                : `cz-focus inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {variant === "labeled" && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
