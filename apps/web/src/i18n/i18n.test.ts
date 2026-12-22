import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALES,
  isUnlocalizedPath,
  languageAlternates,
  localizePath,
  negotiateLocale,
  splitLocale,
  toLocale,
} from "./config";
import { formatMessage, formatRich, messageSignature } from "./format";
import { EN_MESSAGES, NAMESPACES, SERVER_ONLY_NAMESPACES, loadLocaleMessages } from "./messages";
import { createTranslator } from "./translator";

describe("locale registry and paths", () => {
  it("registers unique, well-formed locales with English as the default", () => {
    const codes = LOCALES.map((l) => l.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toContain(DEFAULT_LOCALE);
    for (const locale of LOCALES) {
      expect(locale.code).toMatch(/^[a-z]{2,3}(-[a-z0-9]+)?$/);
      expect(["ltr", "rtl"]).toContain(locale.dir);
      expect(() => new Intl.NumberFormat(locale.tag)).not.toThrow();
      expect(locale.nativeName.length).toBeGreaterThan(0);
    }
    expect(toLocale("xx")).toBe("en");
    expect(toLocale("hi")).toBe("hi");
  });

  it("splits and builds localized paths", () => {
    expect(splitLocale("/hi/academy")).toEqual({ locale: "hi", pathname: "/academy" });
    expect(splitLocale("/hi")).toEqual({ locale: "hi", pathname: "/" });
    expect(splitLocale("/academy")).toEqual({ locale: null, pathname: "/academy" });
    expect(splitLocale("/history")).toEqual({ locale: null, pathname: "/history" });

    expect(localizePath("/academy", "en")).toBe("/academy");
    expect(localizePath("/academy", "hi")).toBe("/hi/academy");
    expect(localizePath("/", "es")).toBe("/es");
    expect(localizePath("/auth?mode=register#top", "fr")).toBe("/fr/auth?mode=register#top");
    // Re-localizing swaps the prefix instead of stacking it.
    expect(localizePath("/hi/academy", "es")).toBe("/es/academy");
    expect(localizePath("/hi/academy", "en")).toBe("/academy");
  });

  it("never prefixes APIs, files, anchors, or external URLs", () => {
    for (const href of [
      "/api/v1/health",
      "/auth/callback?code=1",
      "/robots.txt",
      "/brand/consinzo-mark.svg",
      "https://example.com/academy",
      "//example.com/x",
      "#section",
      "mailto:team@example.com",
    ]) {
      expect(localizePath(href, "hi")).toBe(href);
    }
    expect(isUnlocalizedPath("/manifest.webmanifest")).toBe(true);
    expect(isUnlocalizedPath("/u/alice.eth")).toBe(true);
    expect(isUnlocalizedPath("/challenges/erc20-token-vault")).toBe(false);
  });

  it("negotiates Accept-Language by quality and primary subtag", () => {
    expect(negotiateLocale("hi-IN,hi;q=0.9,en;q=0.8")).toBe("hi");
    expect(negotiateLocale("pt-PT;q=0.7, zh-TW;q=0.9")).toBe("zh");
    expect(negotiateLocale("xx-YY, en;q=0.5")).toBe("en");
    expect(negotiateLocale("xx, *;q=0.1")).toBeNull();
    expect(negotiateLocale("")).toBeNull();
    expect(negotiateLocale(null)).toBeNull();
  });

  it("lists every language plus x-default as hreflang alternates", () => {
    const alternates = languageAlternates("/academy");
    expect(Object.keys(alternates)).toHaveLength(LOCALES.length + 1);
    expect(alternates["x-default"]).toBe("/academy");
    expect(alternates.hi).toBe("/hi/academy");
    expect(alternates["pt-BR"]).toBe("/pt/academy");
  });
});

describe("message formatting", () => {
  it("interpolates values and leaves unknown placeholders visible", () => {
    expect(formatMessage("Hello {name}", "en", { name: "Ada" })).toBe("Hello Ada");
    expect(formatMessage("Hello {name}", "en")).toBe("Hello {name}");
    expect(formatMessage("{points, number} pts", "en", { points: 12345 })).toBe("12,345 pts");
    expect(formatMessage("{points, number} pts", "de", { points: 12345 })).toBe("12.345 pts");
  });

  it("selects plural forms with each language's own rules", () => {
    const en = "{count, plural, =0 {No lessons} one {# lesson} other {# lessons}}";
    expect(formatMessage(en, "en", { count: 0 })).toBe("No lessons");
    expect(formatMessage(en, "en", { count: 1 })).toBe("1 lesson");
    expect(formatMessage(en, "en", { count: 2500 })).toBe("2,500 lessons");

    const ru = "{count, plural, one {# урок} few {# урока} many {# уроков} other {# урока}}";
    expect(formatMessage(ru, "ru", { count: 1 })).toBe("1 урок");
    expect(formatMessage(ru, "ru", { count: 3 })).toBe("3 урока");
    expect(formatMessage(ru, "ru", { count: 5 })).toBe("5 уроков");
    expect(formatMessage(ru, "ru", { count: 21 })).toBe("21 урок");

    // Languages without plural inflection only need `other`.
    expect(formatMessage("{count, plural, other {# 课}}", "zh-Hans", { count: 1 })).toBe("1 课");
  });

  it("supports select and nesting", () => {
    const message =
      "{role, select, admin {Admin} other {{count, plural, one {# member} other {# members}}}}";
    expect(formatMessage(message, "en", { role: "admin", count: 3 })).toBe("Admin");
    expect(formatMessage(message, "en", { role: "user", count: 3 })).toBe("3 members");
  });

  it("treats malformed syntax as literal text instead of throwing", () => {
    expect(formatMessage("a { b", "en")).toBe("a { b");
    expect(formatMessage("mapping(address => uint256) {x, plural}", "en", { x: 1 })).toBe(
      "mapping(address => uint256) {x, plural}"
    );
    expect(formatMessage("1 < 2 and <b>unclosed", "en")).toBe("1 < 2 and <b>unclosed");
  });

  it("renders rich text tags and drops them for plain output", () => {
    const message = "Read the <link>{what} docs</link> first";
    expect(formatMessage(message, "en", { what: "API" })).toBe("Read the API docs first");
    const parts = formatRich(message, "en", { what: "API" }, (children, tag) => ({ tag, children }));
    expect(parts).toEqual(["Read the ", { tag: "link", children: ["API docs"] }, " first"]);
  });

  it("reports the placeholders and tags a message uses", () => {
    expect(
      messageSignature("<b>{count, plural, one {# of {total}} other {# of {total}}}</b> by {name}")
    ).toEqual({ args: ["count", "name", "total"], tags: ["b"], selects: [], problems: [] });
    const signature = messageSignature("{kind, select, a {A} other {{n, plural, uno {x} other {y}}}}");
    expect(signature.selects).toEqual(["kind:a|other"]);
    expect(signature.problems).toHaveLength(1);
  });
});

describe("translator", () => {
  const english = { demo: { hello: "Hello {name}", only: "English only", n: "{count, plural, one {# day} other {# days}}" } };
  const hindi = { demo: { hello: "नमस्ते {name}" } };
  const hi = createTranslator("hi", hindi, english);

  it("translates, falls back to English per key, then to the key itself", () => {
    expect(hi.tx("demo.hello", { name: "Ada" })).toBe("नमस्ते Ada");
    expect(hi.tx("demo.only")).toBe("English only");
    expect(hi.tx("demo.missing")).toBe("demo.missing");
    expect(hi.tx("demo.missing", undefined, "Fallback")).toBe("Fallback");
    expect(hi.has("demo.only")).toBe(true);
    expect(hi.has("demo.missing")).toBe(false);
  });

  it("formats an English fallback with English plural rules", () => {
    // Hindi treats 0 as "one"; the untranslated English message must still read "0 days".
    expect(hi.tx("demo.n", { count: 0 })).toBe("0 days");
  });

  it("formats numbers, dates, lists and relative time in the locale", () => {
    const de = createTranslator("de", {}, english);
    expect(de.number(1234567.5)).toBe("1.234.567,5");
    expect(de.date("2026-03-09T12:00:00Z", { dateStyle: "long", timeZone: "UTC" })).toBe("9. März 2026");
    expect(de.date("not a date")).toBe("");
    expect(de.list(["A", "B", "C"])).toBe("A, B und C");
    const now = Date.UTC(2026, 0, 10);
    expect(createTranslator("en", english).relativeTime(now - 3 * 86_400_000, now)).toBe("3 days ago");
    expect(createTranslator("es", {}, english).relativeTime(now + 2 * 3_600_000, now)).toBe("dentro de 2 horas");
  });
});

describe("catalogs", () => {
  const messagesDir = path.resolve(__dirname, "messages");

  it("has a directory and loader for every registered locale", async () => {
    for (const { code } of LOCALES) {
      expect(fs.existsSync(path.join(messagesDir, code, "index.ts")), code).toBe(true);
      const messages = await loadLocaleMessages(code);
      expect(Object.keys(messages).sort(), code).toEqual([...NAMESPACES].sort());
    }
  });

  it("keeps every translation aligned with English keys, placeholders and tags", async () => {
    const problems: string[] = [];
    for (const { code } of LOCALES) {
      if (code === DEFAULT_LOCALE) continue;
      const messages = await loadLocaleMessages(code);
      for (const [namespace, entries] of Object.entries(messages)) {
        for (const [key, value] of Object.entries(entries ?? {})) {
          const original = EN_MESSAGES[namespace]?.[key];
          if (original === undefined) {
            problems.push(`${code}/${namespace}: unknown key "${key}"`);
            continue;
          }
          if (!value) continue;
          if (JSON.stringify(messageSignature(value)) !== JSON.stringify(messageSignature(original))) {
            problems.push(`${code}/${namespace}: "${key}" placeholders or tags differ from English`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("only marks existing namespaces as server-only", () => {
    for (const namespace of SERVER_ONLY_NAMESPACES) {
      expect(NAMESPACES as readonly string[]).toContain(namespace);
    }
  });
});
