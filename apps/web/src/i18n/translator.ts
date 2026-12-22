import { Fragment, createElement, type ReactNode } from "react";
import { DEFAULT_LOCALE, getLocaleDefinition, type Locale } from "./config";
import { formatMessage, formatRich, type MessageValues } from "./format";
import type { LocaleMessages, MessageKey } from "./types";

export type RichTags = Record<string, (children: ReactNode) => ReactNode>;

export interface Translator {
  readonly locale: Locale;
  /** BCP 47 tag used for `Intl` formatting. */
  readonly tag: string;
  readonly dir: "ltr" | "rtl";
  /** Translates a catalog key. Falls back to English, then to the key itself. */
  t(key: MessageKey, values?: MessageValues): string;
  /** Like `t`, for keys built at runtime. Returns `fallback` (or the key) when unknown. */
  tx(key: string, values?: MessageValues, fallback?: string): string;
  /** Translates a message containing `<tag>…</tag>` markers into React nodes. */
  rich(key: MessageKey, tags: RichTags, values?: MessageValues): ReactNode;
  has(key: string): boolean;
  number(value: number, options?: Intl.NumberFormatOptions): string;
  date(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string;
  /** "3 days ago" / "in 2 hours", picked from the distance between `value` and `now`. */
  relativeTime(value: Date | string | number, now?: Date | number): string;
  /** "A, B, and C" in the locale's own conjunction style. */
  list(items: readonly string[], type?: "conjunction" | "disjunction"): string;
}

function lookup(messages: LocaleMessages, key: string): string | undefined {
  const dot = key.indexOf(".");
  if (dot <= 0) return undefined;
  const value = messages[key.slice(0, dot)]?.[key.slice(dot + 1)];
  return typeof value === "string" && value !== "" ? value : undefined;
}

const RELATIVE_STEPS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/**
 * Builds a translator for one locale. `fallback` is the English catalog; pass the same
 * object as `messages` when the locale is English.
 */
export function createTranslator(
  locale: Locale,
  messages: LocaleMessages,
  fallback: LocaleMessages = messages
): Translator {
  const definition = getLocaleDefinition(locale);
  const tag = definition.tag;
  const fallbackTag = getLocaleDefinition(DEFAULT_LOCALE).tag;

  /** The message and the locale whose plural/number rules it was written for. */
  const resolve = (key: string): [string, string] | undefined => {
    const own = lookup(messages, key);
    if (own !== undefined) return [own, tag];
    const english = lookup(fallback, key);
    return english === undefined ? undefined : [english, fallbackTag];
  };

  const tx: Translator["tx"] = (key, values, fallbackText) => {
    const found = resolve(key);
    if (!found) return fallbackText ?? key;
    return formatMessage(found[0], found[1], values);
  };

  const toDate = (value: Date | string | number) => (value instanceof Date ? value : new Date(value));

  return {
    locale,
    tag,
    dir: definition.dir,
    t: (key, values) => tx(key, values),
    tx,
    rich(key, tags, values = {}) {
      const found = resolve(key);
      if (!found) return key;
      const parts = formatRich<ReactNode>(found[0], found[1], values, (children, name) => {
        const content = children.length === 1 ? children[0] : createElement(Fragment, null, ...children);
        const renderer = tags[name];
        return renderer ? renderer(content) : content;
      });
      return createElement(Fragment, null, ...parts);
    },
    has: (key) => resolve(key) !== undefined,
    number: (value, options) => new Intl.NumberFormat(tag, options).format(value),
    date(value, options = { dateStyle: "medium" }) {
      const date = toDate(value);
      return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(tag, options).format(date);
    },
    relativeTime(value, now = Date.now()) {
      const date = toDate(value);
      if (Number.isNaN(date.getTime())) return "";
      const seconds = Math.round((date.getTime() - (now instanceof Date ? now.getTime() : now)) / 1000);
      const format = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
      for (const [unit, size] of RELATIVE_STEPS) {
        if (Math.abs(seconds) >= size) return format.format(Math.trunc(seconds / size), unit);
      }
      return format.format(Math.trunc(seconds), "second");
    },
    list: (items, type = "conjunction") => new Intl.ListFormat(tag, { style: "long", type }).format(items),
  };
}
