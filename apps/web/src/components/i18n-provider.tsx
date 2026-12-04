"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  LANGUAGE_STORAGE_KEY,
  parseLanguageCode,
  UI_MESSAGES,
  type LanguageCode,
} from "@/lib/i18n-catalog";
import { translateUiText } from "@/lib/i18n-phrases";

interface I18nContextValue {
  lang: LanguageCode;
  setLanguage: (next: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  setLanguage: () => {},
  t: (key, fallback) => UI_MESSAGES.en[key] ?? fallback ?? key,
});

const SKIP_TAGS = new Set(["CODE", "PRE", "KBD", "SAMP", "SCRIPT", "STYLE", "NOSCRIPT", "SVG", "TEXTAREA"]);
const TRANSLATED_ATTRS = ["placeholder", "title", "aria-label"] as const;

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (
    el.closest(
      "code, pre, kbd, samp, svg, .monaco-editor, .cm-editor, [data-no-translate], [data-code-block]"
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Provides multi-language state (`en`, `hi`, `es`, `fr`, `zh`, `ru`, `ja`, `de`, `pt`, `ko`)
 * and synchronizes visible non-code DOM text & attributes cleanly across all platform pages.
 */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<LanguageCode>("en");
  const textOriginalsRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const attrOriginalsRef = useRef<WeakMap<Element, Record<string, string>>>(new WeakMap());
  const hasTranslatedRef = useRef(false);
  const phraseCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    try {
      const saved = parseLanguageCode(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
      setLangState(saved);
    } catch {
      /* ignore restricted storage */
    }
  }, []);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      document.cookie = `${LANGUAGE_STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return UI_MESSAGES[lang]?.[key] ?? UI_MESSAGES.en[key] ?? fallback ?? key;
    },
    [lang]
  );

  // Sync <html lang> and apply DOM translation outside coding blocks (0ms fast-path for default English)
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === "en" && !hasTranslatedRef.current) {
      return;
    }

    const textOriginals = textOriginalsRef.current;
    const attrOriginals = attrOriginalsRef.current;
    const cache = phraseCacheRef.current;
    let isApplying = false;

    const translateCached = (text: string): string => {
      if (lang === "en") return text;
      const cacheKey = `${lang}\0${text}`;
      const hit = cache.get(cacheKey);
      if (hit !== undefined) return hit;
      const translated = translateUiText(text, lang);
      if (cache.size > 4000) cache.clear();
      cache.set(cacheKey, translated);
      return translated;
    };

    const processNode = (root: Node) => {
      if (!root) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let current: Node | null = walker.currentNode;

      while (current) {
        if (current.nodeType === Node.ELEMENT_NODE) {
          const el = current as Element;
          if (!shouldSkipElement(el)) {
            for (const attr of TRANSLATED_ATTRS) {
              const curVal = el.getAttribute(attr);
              if (!curVal) continue;
              let record = attrOriginals.get(el);
              if (!record) {
                record = {};
                attrOriginals.set(el, record);
              }
              if (!(attr in record)) {
                record[attr] = curVal;
              }
              const orig = record[attr] ?? curVal;
              const nextVal = translateCached(orig);
              if (el.getAttribute(attr) !== nextVal) {
                el.setAttribute(attr, nextVal);
              }
            }
          }
        } else if (current.nodeType === Node.TEXT_NODE) {
          const textNode = current as Text;
          const parentEl = textNode.parentElement;
          if (parentEl && !shouldSkipElement(parentEl)) {
            const curVal = textNode.nodeValue ?? "";
            if (curVal.trim()) {
              let orig = textOriginals.get(textNode);
              if (orig === undefined) {
                orig = curVal;
                textOriginals.set(textNode, orig);
              }
              const nextVal = translateCached(orig);
              if (curVal !== nextVal) {
                textNode.nodeValue = nextVal;
              }
            }
          }
        }
        current = walker.nextNode();
      }
    };

    const runTranslationPass = () => {
      if (isApplying) return;
      isApplying = true;
      try {
        processNode(document.body);
      } finally {
        isApplying = false;
      }
    };

    if (lang === "en") {
      runTranslationPass();
      hasTranslatedRef.current = false;
      return;
    }

    hasTranslatedRef.current = true;
    runTranslationPass();

    const queuedNodes = new Set<Node>();
    let rafId = 0;

    const flushQueued = () => {
      rafId = 0;
      if (isApplying || queuedNodes.size === 0) return;
      isApplying = true;
      try {
        queuedNodes.forEach((node) => {
          if (node.isConnected) processNode(node);
        });
        queuedNodes.clear();
      } finally {
        isApplying = false;
      }
    };

    const observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      for (const m of mutations) {
        if (m.type === "childList") {
          m.addedNodes.forEach((n) => queuedNodes.add(n));
        }
      }
      if (!rafId && queuedNodes.size > 0) {
        rafId = window.requestAnimationFrame(flushQueued);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [lang, pathname]);

  return (
    <I18nContext.Provider value={{ lang, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
