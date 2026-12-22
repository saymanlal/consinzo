import type { MetadataRoute } from "next";
import { ECOSYSTEM_REGISTRY, LANGUAGE_REGISTRY } from "@consinzo/ecosystem-registry";
import { ACADEMY_COURSES } from "@/lib/academy";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { languageAlternates } from "@/i18n/config";
import { PUBLIC_ROUTES, getSiteUrl } from "@/lib/site";

/**
 * Sections whose pages are translated. Their sitemap entries list every language as an
 * `hreflang` alternate; other pages are English-only and are listed once.
 */
const TRANSLATED_SECTIONS = [
  "/challenges",
  "/academy",
  "/ecosystems",
  "/languages",
  "/knowledge",
  "/protocols",
  "/leaderboard",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const entry = (routePath: string): MetadataRoute.Sitemap[number] => {
    const translated =
      routePath === "" ||
      TRANSLATED_SECTIONS.some((s) => routePath === s || routePath.startsWith(`${s}/`));
    return {
      url: `${baseUrl}${routePath}`,
      lastModified: now,
      ...(translated
        ? {
            alternates: {
              languages: Object.fromEntries(
                Object.entries(languageAlternates(routePath || "/")).map(([tag, href]) => [
                  tag,
                  `${baseUrl}${href === "/" ? "" : href}`,
                ])
              ),
            },
          }
        : {}),
    };
  };

  const staticRoutes = PUBLIC_ROUTES.map((route) => entry(route.path));

  const academyRoutes = ACADEMY_COURSES.map((c) => entry(`/academy/${c.slug}`));

  const ecosystemRoutes = ECOSYSTEM_REGISTRY.map((e) => entry(`/ecosystems/${e.id}`));

  const languageRoutes = LANGUAGE_REGISTRY.map((l) => entry(`/languages/${l.id}`));

  const challengeRoutes = listPublishedChallenges().map((c) => entry(`/challenges/${c.slug}`));

  const knowledgeRoutes = KNOWLEDGE_ENTRIES.map((k) => entry(`/knowledge/${k.slug}`));

  return [
    ...staticRoutes,
    ...academyRoutes,
    ...ecosystemRoutes,
    ...languageRoutes,
    ...challengeRoutes,
    ...knowledgeRoutes,
  ];
}
