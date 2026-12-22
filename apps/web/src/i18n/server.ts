import { cache } from "react";
import { DEFAULT_LOCALE, toLocale, type Locale } from "./config";
import { EN_MESSAGES, loadLocaleMessages, SERVER_ONLY_NAMESPACES } from "./messages";
import { createTranslator, type Translator } from "./translator";
import type { LocaleMessages } from "./types";

/** Catalog for a locale (English for unknown values). Cached per request. */
export const getMessages = cache(async (locale: Locale): Promise<LocaleMessages> => {
  if (locale === DEFAULT_LOCALE) return EN_MESSAGES;
  try {
    return await loadLocaleMessages(locale);
  } catch {
    return {};
  }
});

/**
 * Translator for Server Components, route handlers, and `generateMetadata`:
 *
 *   const { t } = await getI18n((await params).locale);
 */
export const getI18n = cache(async (rawLocale: string | undefined): Promise<Translator> => {
  const locale = toLocale(rawLocale);
  return createTranslator(locale, await getMessages(locale), EN_MESSAGES);
});

function withoutServerOnly(messages: LocaleMessages): LocaleMessages {
  const out: Record<string, Readonly<Record<string, string>> | undefined> = {};
  for (const [namespace, entries] of Object.entries(messages)) {
    if (!SERVER_ONLY_NAMESPACES.has(namespace)) out[namespace] = entries;
  }
  return out;
}

/**
 * What the browser needs to translate Client Components: the locale's own catalog, and as
 * `fallback` only the English strings that locale has not translated yet (so nothing is
 * sent twice). Namespaces that only Server Components read never ship to the browser.
 */
export async function getClientMessages(
  locale: Locale
): Promise<{ messages: LocaleMessages; fallback: LocaleMessages }> {
  const english = withoutServerOnly(EN_MESSAGES);
  if (locale === DEFAULT_LOCALE) return { messages: english, fallback: {} };
  const own = withoutServerOnly(await getMessages(locale));
  const fallback: Record<string, Readonly<Record<string, string>>> = {};
  for (const [namespace, entries] of Object.entries(english)) {
    const translated = own[namespace] ?? {};
    const missing: Record<string, string> = {};
    for (const [key, value] of Object.entries(entries ?? {})) {
      if (!translated[key]) missing[key] = value;
    }
    if (Object.keys(missing).length > 0) fallback[namespace] = missing;
  }
  return { messages: own, fallback };
}
