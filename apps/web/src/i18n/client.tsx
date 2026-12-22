"use client";

import React, { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { createTranslator, type Translator } from "./translator";
import type { LocaleMessages } from "./types";

const I18nContext = createContext<Translator>(createTranslator(DEFAULT_LOCALE, {}));

/**
 * Makes the request's locale and catalog available to Client Components. Rendered once in
 * the root layout, which loads the messages on the server, so the first paint is already in
 * the visitor's language.
 */
export function I18nProvider({
  locale,
  messages,
  fallback,
  children,
}: {
  locale: Locale;
  messages: LocaleMessages;
  fallback: LocaleMessages;
  children: React.ReactNode;
}) {
  const translator = useMemo(
    () => createTranslator(locale, messages, fallback),
    [locale, messages, fallback]
  );
  return <I18nContext.Provider value={translator}>{children}</I18nContext.Provider>;
}

/** Translator for Client Components: `const { t, locale, number, date } = useI18n();` */
export function useI18n(): Translator {
  return useContext(I18nContext);
}

export function useLocale(): Locale {
  return useContext(I18nContext).locale;
}
