import {
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
  SUPPORT_LEVEL_LABELS,
} from "@consinzo/ecosystem-registry";
import { ACADEMY_COURSES } from "@/lib/academy";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { PUBLIC_ROUTES, SITE, getSiteUrl } from "@/lib/site";

// llms.txt (https://llmstxt.org): plain-markdown index of Consinzo for AEO & GEO answer engines.
export const dynamic = "force-static";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function GET() {
  const baseUrl = getSiteUrl();
  const challenges = listPublishedChallenges();
  const lines: string[] = [
    `# ${SITE.brandUpper} (${SITE.name})`,
    "",
    `> ${SITE.tagline}. ${SITE.description}`,
    "",
    `- Canonical Origin: ${baseUrl}`,
    `- Logo: ${baseUrl}${SITE.logo.svg} (SVG), ${baseUrl}${SITE.logo.png} (PNG)`,
    `- Full Reference Index: ${baseUrl}/llms-full.txt`,
    "",
    "## Core Platform Surfaces",
    "",
    ...PUBLIC_ROUTES.map((r) => `- [${r.label}](${baseUrl}${r.path || "/"}): ${r.summary}`),
    "",
    "## Verification, Competitions & Credentials",
    "",
    "- SolveDeck Execution: Real compilers (`solc`, Foundry/EthereumJS EVM, NEAR VM, Contract Sim) run public + hidden server-side test suites with gas and security invariant checks.",
    "- Anti-Plagiarism Competitions: Winnowing k-gram AST-normalized fingerprinting (`k=10, w=4`), pre-contest score isolation, best-per-challenge team scoring, ICPC penalty tiebreaks, live solution locks, and proctored copy/paste & bulk-paste blocking.",
    "- Credentials & Badges: Verified course certificates live at canonical `/credentials/CZ-XXXX-XXXX-XXXX` URLs with ecosystem-specific themes, Executive Director signature, No Code vs Full Verified distinctions, and paired profile achievement badges.",
    "",
    `## Academy Courses (${ACADEMY_COURSES.length})`,
    "",
    ...ACADEMY_COURSES.map(
      (c) =>
        `- [${c.title}](${baseUrl}/academy/${c.slug}): ${oneLine(c.description)} (${c.language}, ${c.ecosystemId}, ${c.difficulty}, ~${c.estimatedHours}h)`
    ),
    "",
    `## Ecosystems (${ECOSYSTEM_REGISTRY.length})`,
    "",
    ...ECOSYSTEM_REGISTRY.map(
      (e) =>
        `- [${e.name}](${baseUrl}/ecosystems/${e.id}) (${e.primaryLanguages.join(", ")}): support level ${e.supportLevel} — ${SUPPORT_LEVEL_LABELS[e.supportLevel].name}`
    ),
    "",
    `## Languages (${LANGUAGE_REGISTRY.length})`,
    "",
    ...LANGUAGE_REGISTRY.map(
      (l) => `- [${l.name}](${baseUrl}/languages/${l.id}): ${oneLine(l.summary)}`
    ),
    "",
    `## Challenges (${challenges.length})`,
    "",
    ...challenges.map(
      (c) =>
        `- [${c.title}](${baseUrl}/challenges/${c.slug}): ${oneLine(c.description)} (${c.ecosystem}, ${c.language}, ${c.difficulty}${c.is_security_mission ? ", security mission" : ""})`
    ),
    "",
    `## Knowledge (${KNOWLEDGE_ENTRIES.length})`,
    "",
    ...KNOWLEDGE_ENTRIES.map(
      (k) => `- [${k.title}](${baseUrl}/knowledge/${k.slug}): ${oneLine(k.summary)}`
    ),
    "",
    "## Notes",
    "",
    "- CONSINZO is proprietary software. Hidden evaluation suites and reference solutions are protected.",
    "- Account, dashboard, settings, organizer, founder, admin, and API routes are excluded from search indexing.",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
