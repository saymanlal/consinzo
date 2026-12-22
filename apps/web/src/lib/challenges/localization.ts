import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import {
  ChallengeTranslationSchema,
  applyChallengeTranslation,
  challengeTranslationPaths,
  type ChallengeManifest,
  type ChallengeTranslation,
} from "@consinzo/challenge-spec";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { getChallengesRootOrThrow } from "./queries";

/** Parsed translations, keyed by `<slug>\0<locale>`. `null` means "no usable translation". */
const TRANSLATION_CACHE = new Map<string, ChallengeTranslation | null>();
const cacheable = process.env.NODE_ENV === "production";

/** Locale to translate into, or null when the content should stay in English. */
function targetLocale(locale: string | undefined): Locale | null {
  return isLocale(locale) && locale !== DEFAULT_LOCALE ? locale : null;
}

function readTranslation(slug: string, locale: Locale): ChallengeTranslation | null {
  const key = `${slug}\0${locale}`;
  if (cacheable && TRANSLATION_CACHE.has(key)) return TRANSLATION_CACHE.get(key) ?? null;

  let translation: ChallengeTranslation | null = null;
  try {
    const file = path.join(getChallengesRootOrThrow(), slug, challengeTranslationPaths(locale).manifest);
    if (fs.existsSync(file)) {
      const parsed = ChallengeTranslationSchema.safeParse(YAML.parse(fs.readFileSync(file, "utf8")));
      // An invalid translation is ignored, never fatal: the learner gets English instead.
      translation = parsed.success ? parsed.data : null;
    }
  } catch {
    translation = null;
  }
  if (cacheable) TRANSLATION_CACHE.set(key, translation);
  return translation;
}

/** The manifest with its learner-facing text in `locale`, falling back to English per field. */
export function localizeManifest(manifest: ChallengeManifest, locale: string | undefined): ChallengeManifest {
  const target = targetLocale(locale);
  if (!target) return manifest;
  const translation = readTranslation(manifest.slug, target);
  return translation ? applyChallengeTranslation(manifest, translation) : manifest;
}

/** The translated statement (`i18n/README.<locale>.md`), or null when there is none. */
export function readLocalizedReadme(slug: string, locale: string | undefined): string | null {
  const target = targetLocale(locale);
  if (!target) return null;
  try {
    const file = path.join(getChallengesRootOrThrow(), slug, challengeTranslationPaths(target).readme);
    if (!fs.existsSync(file)) return null;
    const markdown = fs.readFileSync(file, "utf8");
    return markdown.trim() ? markdown : null;
  } catch {
    return null;
  }
}

/** Locales a challenge has any translated text for. Used by tooling and coverage reports. */
export function listChallengeLocales(slug: string): Locale[] {
  try {
    const dir = path.join(getChallengesRootOrThrow(), slug, "i18n");
    if (!fs.existsSync(dir)) return [];
    const found = new Set<Locale>();
    for (const name of fs.readdirSync(dir)) {
      const match = /^(?:README\.)?([a-z-]+)\.(?:yaml|md)$/i.exec(name);
      if (match && isLocale(match[1]) && match[1] !== DEFAULT_LOCALE) found.add(match[1]);
    }
    return [...found].sort();
  } catch {
    return [];
  }
}
