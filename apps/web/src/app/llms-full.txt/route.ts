import {
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
  SUPPORT_LEVEL_LABELS,
} from "@consinzo/ecosystem-registry";
import { ACADEMY_COURSES } from "@/lib/academy";
import { listPublishedChallenges } from "@/lib/challenges";
import { KNOWLEDGE_ENTRIES } from "@/lib/knowledge";
import { PUBLIC_ROUTES, SITE, getSiteUrl } from "@/lib/site";

// llms-full.txt (https://llmstxt.org): comprehensive markdown reference for AI search engines (GEO/AEO).
export const dynamic = "force-static";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function GET() {
  const baseUrl = getSiteUrl();
  const challenges = listPublishedChallenges();

  const lines: string[] = [
    `# ${SITE.brandUpper} — Complete Technical & Product Reference`,
    "",
    `> ${SITE.title}: ${SITE.description}`,
    "",
    "## 1. Platform Overview & Architecture",
    "",
    "- Product Name: Consinzo (CONSINZO)",
    `- Website: ${baseUrl}`,
    "- Core Pillars: Write -> Compile & Run -> Break & Patch -> Verify & Prove",
    "- Execution Backends: Solidity (`solc`) + EthereumJS EVM worker pool, NEAR TypeScript VM (`near-sdk-js`), and ecosystem contract simulation harnesses.",
    "- Verification Guarantee: Public tests provide local IDE feedback; challenge passes, points, contest standings, badges, and certificates require passing hidden server-side evaluation suites.",
    "",
    "## 2. Commercial Plans & Audiences",
    "",
    "- Community ($0): Public SolveDeck challenges, Academy & Knowledge Base, public `/u/[username]` portfolios, community contests.",
    "- Professional ($29/mo or $290/yr): Extended daily runs, advanced Security & Protocol Labs, verified skill assessments, downloadable completion certificates.",
    "- Teams ($99/mo or $990/yr): Up to 10 seats, shared Studio workspaces, team assessment benchmarks, priority execution queue.",
    "- Enterprise (Custom): Private challenge/security lab authoring, candidate technical assessments, organization RBAC, REST API & audit logs.",
    "- Institutional (Custom): University & bootcamp cohorts, faculty dashboards, automated grading, placement-ready portfolios.",
    "",
    "## 3. Fair Competitions & Anti-Plagiarism Engine",
    "",
    "- Winnowing Structural Fingerprinting: Strips comments/imports/starter boilerplate, normalizes identifiers/literals, and flags non-teammate code similarity (>=78% high, >=92% critical).",
    "- Proctored Competition Mode: Blocks clipboard copy/cut/paste, drag/drop, context menus, prompt selection, CLI copy shortcuts, and bulk-paste injections inside active contests.",
    "- Integrity Rules: Window-isolated scoring (`[startsAt, endsAt]`), live reference solution locks, 1-team-per-user and max-team-size limits, best-per-challenge team scoring, Cumulative Points & ICPC Time-Penalty modes.",
    "",
    "## 4. Public Routes",
    "",
    ...PUBLIC_ROUTES.map((r) => `- ${baseUrl}${r.path || "/"} — **${r.label}**: ${r.summary}`),
    "",
    `## 5. Developer Academy (${ACADEMY_COURSES.length} Courses)`,
    "",
    ...ACADEMY_COURSES.map(
      (c) =>
        `- **${c.title}** (${baseUrl}/academy/${c.slug}): Track=${c.trackType}, Language=${c.language}, Ecosystem=${c.ecosystemId}, Level=${c.difficulty}, Duration=~${c.estimatedHours}h — ${oneLine(c.description)}`
    ),
    "",
    `## 6. Supported Blockchains (${ECOSYSTEM_REGISTRY.length})`,
    "",
    ...ECOSYSTEM_REGISTRY.map(
      (e) =>
        `- **${e.name}** (${baseUrl}/ecosystems/${e.id}): Languages=${e.primaryLanguages.join(", ")}, Level=${e.supportLevel} (${SUPPORT_LEVEL_LABELS[e.supportLevel].name}) — ${oneLine(e.architectureNotes)}`
    ),
    "",
    `## 7. Smart Contract Languages (${LANGUAGE_REGISTRY.length})`,
    "",
    ...LANGUAGE_REGISTRY.map(
      (l) => `- **${l.name}** (${baseUrl}/languages/${l.id}): ${oneLine(l.summary)}`
    ),
    "",
    `## 8. Engineering Knowledge Base (${KNOWLEDGE_ENTRIES.length} Entries)`,
    "",
    ...KNOWLEDGE_ENTRIES.map(
      (k) => `- **${k.title}** (${baseUrl}/knowledge/${k.slug}): ${oneLine(k.summary)}`
    ),
    "",
    `## 9. Published Challenges (${challenges.length})`,
    "",
    ...challenges.map(
      (c) =>
        `- **${c.title}** (${baseUrl}/challenges/${c.slug}): Ecosystem=${c.ecosystem}, Language=${c.language}, Difficulty=${c.difficulty}${c.is_security_mission ? ", Security Mission" : ""} — ${oneLine(c.description)}`
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
