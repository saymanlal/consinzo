/**
 * Locale registry: the single place that says which human languages the platform speaks.
 *
 * Adding a language is three steps and no component changes:
 *   1. add an entry to `LOCALES` below,
 *   2. run `pnpm i18n:sync` to scaffold `src/i18n/messages/<code>/`,
 *   3. translate the JSON files (anything left out falls back to English).
 *
 * Source code, contract syntax and terminal output are never translated.
 */
export interface LocaleDefinition {
  /** URL segment and catalog directory, e.g. `hi` in `/hi/academy`. */
  code: string;
  /** Name in English, for admin screens and logs. */
  name: string;
  /** Name in the language itself, shown in the language switcher. */
  nativeName: string;
  /** Text direction. Right-to-left locales set `dir="rtl"` on `<html>`. */
  dir: "ltr" | "rtl";
  /** BCP 47 tag for `<html lang>`, `hreflang`, and `Intl` formatting. */
  tag: string;
  /** Open Graph locale. */
  og: string;
}

export const LOCALES = [
  { code: "en", name: "English", nativeName: "English", dir: "ltr", tag: "en", og: "en_US" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", dir: "ltr", tag: "hi", og: "hi_IN" },
  { code: "es", name: "Spanish", nativeName: "Español", dir: "ltr", tag: "es", og: "es_ES" },
  { code: "fr", name: "French", nativeName: "Français", dir: "ltr", tag: "fr", og: "fr_FR" },
  { code: "de", name: "German", nativeName: "Deutsch", dir: "ltr", tag: "de", og: "de_DE" },
  { code: "pt", name: "Portuguese", nativeName: "Português", dir: "ltr", tag: "pt-BR", og: "pt_BR" },
  { code: "ru", name: "Russian", nativeName: "Русский", dir: "ltr", tag: "ru", og: "ru_RU" },
  { code: "zh", name: "Chinese (Simplified)", nativeName: "中文 (简体)", dir: "ltr", tag: "zh-Hans", og: "zh_CN" },
  { code: "ja", name: "Japanese", nativeName: "日本語", dir: "ltr", tag: "ja", og: "ja_JP" },
  { code: "ko", name: "Korean", nativeName: "한국어", dir: "ltr", tag: "ko", og: "ko_KR" },
] as const satisfies readonly LocaleDefinition[];

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_CODES: readonly Locale[] = LOCALES.map((l) => l.code);

/** Cookie (and legacy localStorage key) that remembers the visitor's chosen language. */
export const LOCALE_COOKIE = "consinzo-lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const LOCALE_SET: ReadonlySet<string> = new Set(LOCALE_CODES);

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LOCALE_SET.has(value);
}

/** Any input to a supported locale; unknown values become the default. */
export function toLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getLocaleDefinition(locale: Locale): LocaleDefinition {
  return LOCALES.find((l) => l.code === locale) ?? LOCALES[0];
}

/** Paths that are the same in every language and therefore never get a locale prefix. */
const UNLOCALIZED_PREFIXES = ["/api/", "/_next/", "/auth/callback", "/brand/", "/icons/"];

export function isUnlocalizedPath(pathname: string): boolean {
  if (pathname === "/api" || UNLOCALIZED_PREFIXES.some((p) => pathname.startsWith(p))) return true;
  // Metadata routes and public files: /robots.txt, /sitemap.xml, /icon.svg, …
  return /\.[a-z0-9]{2,12}$/i.test(pathname);
}

/**
 * Splits a pathname into its locale and the locale-free path.
 * `/hi/academy` → `{ locale: "hi", pathname: "/academy" }`; `/academy` → `{ locale: null, … }`.
 */
export function splitLocale(pathname: string): { locale: Locale | null; pathname: string } {
  const match = /^\/([^/?#]+)(\/[^?#]*)?$/.exec(pathname);
  if (match && isLocale(match[1])) {
    return { locale: match[1], pathname: match[2] || "/" };
  }
  return { locale: null, pathname: pathname || "/" };
}

/**
 * Internal href for a locale. English keeps the bare path (`/academy`) so existing links and
 * search results stay valid; every other language is prefixed (`/hi/academy`). External
 * URLs, anchors, and unlocalized paths are returned untouched.
 */
export function localizePath(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const rawPath = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  if (isUnlocalizedPath(rawPath)) return href;
  const bare = splitLocale(rawPath).pathname;
  if (locale === DEFAULT_LOCALE) return `${bare}${rest}`;
  return `/${locale}${bare === "/" ? "" : bare}${rest}`;
}

/**
 * Best supported locale for an `Accept-Language` header, or `null` when nothing matches.
 * Compares primary subtags, so `pt-PT` and `zh-TW` still land on `pt` and `zh`.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale | null {
  if (!acceptLanguage) return null;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
      const quality = q === undefined ? 1 : Number(q);
      return { tag: tag.trim().toLowerCase(), quality: Number.isFinite(quality) ? quality : 0, index };
    })
    .filter((entry) => entry.tag && entry.tag !== "*" && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { tag } of ranked) {
    const primary = tag.split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return null;
}

/** `hreflang` → path map for a locale-free path, including `x-default`. */
export function languageAlternates(path: string): Record<string, string> {
  const alternates: Record<string, string> = {};
  for (const locale of LOCALES) {
    alternates[locale.tag] = localizePath(path || "/", locale.code);
  }
  alternates["x-default"] = localizePath(path || "/", DEFAULT_LOCALE);
  return alternates;
}
