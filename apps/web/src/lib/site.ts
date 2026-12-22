/**
 * Single source of truth for brand + SEO/AEO metadata (layout metadata, JSON-LD,
 * manifest, robots, sitemap, llms.txt).
 */
import { getLocaleDefinition, languageAlternates, localizePath, type Locale } from "@/i18n/config";

export const SITE = {
  name: "Consinzo",
  brandUpper: "CONSINZO",
  tagline: "The Engineering Platform",
  statement: "Build. Test. Break. Master.",
  title: "CONSINZO — The Engineering Platform",
  description:
    "Write, compile, break, and verify smart contracts across Ethereum, Base, Solana, NEAR, and 15+ blockchains with server-graded tests, anti-plagiarism competitions, and verified credentials.",
  keywords: [
    "Consinzo",
    "CONSINZO",
    "smart contract engineering platform",
    "blockchain engineering platform",
    "Solidity challenges",
    "Base blockchain developer course",
    "Ethereum EVM",
    "NEAR smart contracts",
    "Solana Rust smart contracts",
    "smart contract security training",
    "smart contract auditing practice",
    "anti-plagiarism coding competitions",
    "DeFi protocol engineering",
    "Foundry tests",
    "verified Web3 credentials",
  ],
  themeColor: "#09090B",
  backgroundColor: "#FAFAFA",
  locale: "en_US",
  logo: {
    svg: "/brand/consinzo-mark.svg",
    png: "/icons/icon-512.png",
    horizontalSvg: "/brand/consinzo-logo-horizontal.svg",
  },
} as const;

const env = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);

/**
 * Public contact channels. Each one is shown only when its variable is set, so the site
 * never advertises an address or profile that does not exist.
 */
export const CONTACT = {
  email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  securityEmail: env(process.env.NEXT_PUBLIC_SECURITY_EMAIL),
  socials: [
    { id: "x", label: "X", url: env(process.env.NEXT_PUBLIC_SOCIAL_X) },
    { id: "github", label: "GitHub", url: env(process.env.NEXT_PUBLIC_SOCIAL_GITHUB) },
    { id: "discord", label: "Discord", url: env(process.env.NEXT_PUBLIC_SOCIAL_DISCORD) },
    { id: "telegram", label: "Telegram", url: env(process.env.NEXT_PUBLIC_SOCIAL_TELEGRAM) },
    { id: "farcaster", label: "Farcaster", url: env(process.env.NEXT_PUBLIC_SOCIAL_FARCASTER) },
    { id: "linkedin", label: "LinkedIn", url: env(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN) },
  ].filter((s): s is { id: string; label: string; url: string } => Boolean(s.url)),
};

/** Per-page metadata with a self-referencing canonical and matching social cards. */
export function pageMetadata(input: {
  title: string;
  description: string;
  /** Locale-free path, e.g. `/academy`. */
  path: string;
  keywords?: string[];
  noIndex?: boolean;
  /**
   * Language the page is rendered in. When given, the canonical URL points at that
   * language's own address and `hreflang` alternates list every other language. Leave it
   * out on pages that are not translated yet: they keep canonicalising to English.
   */
  locale?: Locale;
}) {
  const fullTitle = `${input.title} | ${SITE.brandUpper}`;
  const url = input.locale ? localizePath(input.path || "/", input.locale) : input.path;
  const ogLocale = input.locale ? getLocaleDefinition(input.locale).og : SITE.locale;
  return {
    title: input.title,
    description: input.description,
    ...(input.keywords ? { keywords: input.keywords } : {}),
    alternates: input.locale
      ? { canonical: url, languages: languageAlternates(input.path) }
      : { canonical: url },
    openGraph: {
      type: "website" as const,
      siteName: SITE.name,
      title: fullTitle,
      description: input.description,
      url,
      locale: ogLocale,
      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description: input.description,
      images: ["/twitter-image.png"],
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

function normalizeOrigin(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withProtocol).origin;
  } catch {
    return trimmed.replace(/\/+$/, "");
  }
}

/** Absolute origin of the deployment, without a path or trailing slash. */
export function getSiteUrl(): string {
  const explicit = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (explicit) return explicit;
  const prodHost = normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (prodHost) return prodHost;
  const vercelHost = normalizeOrigin(process.env.VERCEL_URL);
  if (vercelHost) return vercelHost;
  return "http://localhost:3000";
}

export function absoluteUrl(path = "/"): string {
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Public, indexable top-level routes (shared by sitemap.xml and llms.txt). */
export const PUBLIC_ROUTES = [
  { path: "", label: "Overview", summary: "Platform overview and verified inventory." },
  {
    path: "/challenges",
    label: "SolveDeck",
    summary: "SolveDeck coding workspace and catalogue of smart-contract engineering challenges with public and hidden test suites.",
  },
  {
    path: "/security",
    label: "Security Arena",
    summary: "Exploit and patch missions covering real smart-contract vulnerability classes.",
  },
  {
    path: "/protocols",
    label: "Protocol Lab",
    summary: "Interactive protocol simulators and protocol implementation labs.",
  },
  {
    path: "/ecosystems",
    label: "Ecosystem Hub",
    summary: "Supported blockchain ecosystems, pinned toolchains, and support levels.",
  },
  {
    path: "/languages",
    label: "Language Registry",
    summary: "Smart-contract, ZK circuit, and protocol programming languages mapped to verified ecosystems.",
  },
  {
    path: "/knowledge",
    label: "Knowledge Hub",
    summary: "Reference entries on smart-contract and protocol engineering concepts.",
  },
  {
    path: "/competitions",
    label: "Competitions",
    summary: "Timed contests and team registration.",
  },
  {
    path: "/leaderboard",
    label: "Leaderboard",
    summary: "Daily, weekly, monthly and yearly standings from server-verified passes.",
  },
  { path: "/academy", label: "Academy", summary: "Guided learning tracks." },
  { path: "/studio", label: "Studio", summary: "Multi-file engineering workspaces and starter templates." },
  { path: "/enterprise", label: "Enterprise", summary: "Private technical assessments, organization workspaces, and security training." },
  { path: "/institutions", label: "Institutions", summary: "University cohorts, automated grading, and placement portfolios." },
  { path: "/talent", label: "Talent", summary: "Evidence-backed developer portfolios and technical assessments." },
  { path: "/partnerships", label: "Ecosystem Programs", summary: "Ecosystem developer onboarding, security labs, and sponsored sprints." },
  { path: "/research", label: "Research", summary: "Protocol engineering benchmarks and security studies." },
  { path: "/pricing", label: "Pricing", summary: "Configurable plans for developers, teams, enterprises, and institutions." },
  { path: "/docs", label: "Documentation", summary: "Technical documentation for the platform." },
  { path: "/about", label: "About", summary: "What CONSINZO is and who it is for." },
  { path: "/contact", label: "Contact", summary: "Send the team a message." },
  { path: "/feedback", label: "Report a bug", summary: "Report a bug, suggest an improvement, and rate the platform." },
] as const;

/** schema.org graph describing the organization and developer application. */
export function buildSiteJsonLd() {
  const url = getSiteUrl();
  const sameAs = CONTACT.socials.map((s) => s.url);
  const logo = {
    "@type": "ImageObject",
    "@id": `${url}/#logo`,
    url: `${url}${SITE.logo.png}`,
    contentUrl: `${url}${SITE.logo.png}`,
    width: 512,
    height: 512,
    caption: SITE.name,
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: SITE.name,
        alternateName: [SITE.brandUpper, SITE.title],
        url,
        slogan: SITE.statement,
        description: SITE.description,
        logo,
        image: { "@id": `${url}/#logo` },
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}/#application`,
        name: SITE.name,
        alternateName: SITE.brandUpper,
        url,
        description: SITE.description,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Requires JavaScript",
        image: `${url}/opengraph-image.png`,
        featureList: [
          "Server-verified smart contract coding challenges (SolveDeck)",
          "Exploit and patch Security Arena missions",
          "Multi-chain Developer Academy with No Code and Verified credentials",
          "Anti-plagiarism and copy-paste proctored developer competitions",
        ],
        publisher: { "@id": `${url}/#organization` },
      },
    ],
  };
}
