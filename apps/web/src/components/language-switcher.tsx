"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { useI18n } from "@/i18n/client";
import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localizePath,
  splitLocale,
  type Locale,
} from "@/i18n/config";

/**
 * Remembers the choice in a cookie (the middleware reads it on every later visit) and
 * reloads the current page in the chosen language. A full navigation is deliberate: it
 * swaps `<html lang dir>` and every server-rendered string in one step.
 */
export function useSwitchLocale(): (next: Locale) => void {
  return (next) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
    try {
      window.localStorage.setItem(LOCALE_COOKIE, next);
    } catch {
      /* storage can be blocked; the cookie is what matters */
    }
    // Read at click time rather than through hooks, so the header stays statically rendered.
    const { pathname, search, hash } = window.location;
    const target = localizePath(splitLocale(pathname).pathname, next);
    window.location.assign(`${target}${search}${hash}`);
  };
}

/** Globe button in the header that lists every registered language by its own name. */
export function LanguageSwitcher({ align = "end" }: { align?: "start" | "end" }) {
  const { locale, t } = useI18n();
  const switchLocale = useSwitchLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("shell.language.switch")}
        title={t("shell.language.current", { language: current.nativeName })}
        onClick={() => setOpen((o) => !o)}
        className="cz-focus inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2 text-[11px] font-medium uppercase text-zinc-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
      >
        <Globe className="h-3.5 w-3.5" />
        <span className="font-mono">{current.code}</span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t("shell.language.label")}
          className={`absolute top-full z-50 mt-2 max-h-80 w-48 overflow-y-auto rounded-xl border border-white/15 bg-[#0d0e14] p-1.5 shadow-2xl ${
            align === "end" ? "end-0" : "start-0"
          }`}
        >
          {LOCALES.map((option) => {
            const active = option.code === locale;
            return (
              <li key={option.code} role="option" aria-selected={active}>
                <button
                  type="button"
                  lang={option.tag}
                  dir={option.dir}
                  onClick={() => {
                    setOpen(false);
                    if (!active) switchLocale(option.code);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs ${
                    active ? "bg-white/10 text-white" : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span>{option.nativeName}</span>
                  {active ? (
                    <Check className="h-3.5 w-3.5 text-cyan-300" />
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-zinc-500">{option.code}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
