import type { MetadataRoute } from "next";
import { ECOSYSTEM_REGISTRY, LANGUAGE_REGISTRY } from "@consinzo/ecosystem-registry";
import { ACADEMY_COURSES } from "@/lib/academy";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { PUBLIC_ROUTES, getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = PUBLIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
  }));

  const academyRoutes = ACADEMY_COURSES.map((c) => ({
    url: `${baseUrl}/academy/${c.slug}`,
    lastModified: now,
  }));

  const ecosystemRoutes = ECOSYSTEM_REGISTRY.map((e) => ({
    url: `${baseUrl}/ecosystems/${e.id}`,
    lastModified: now,
  }));

  const languageRoutes = LANGUAGE_REGISTRY.map((l) => ({
    url: `${baseUrl}/languages/${l.id}`,
    lastModified: now,
  }));

  const challengeRoutes = listPublishedChallenges().map((c) => ({
    url: `${baseUrl}/challenges/${c.slug}`,
    lastModified: now,
  }));

  const knowledgeRoutes = KNOWLEDGE_ENTRIES.map((k) => ({
    url: `${baseUrl}/knowledge/${k.slug}`,
    lastModified: now,
  }));

  return [
    ...staticRoutes,
    ...academyRoutes,
    ...ecosystemRoutes,
    ...languageRoutes,
    ...challengeRoutes,
    ...knowledgeRoutes,
  ];
}
