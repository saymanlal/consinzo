/**
 * Share targets, non-AI marketing caption drafts, and free-tier budget enforcement.
 * Strict formatting rules:
 * - Unicode Mathematical Sans-Serif Bold on headings ONLY (zero markdown `**` or `__`).
 * - Zero `--`, em-dashes (`—`), or en-dashes (`–`).
 * - Facts sourced strictly from verified profile / badge metrics.
 */
export type SharePlatformId =
  | "x"
  | "linkedin"
  | "instagram"
  | "reddit"
  | "farcaster"
  | "bluesky"
  | "threads"
  | "lens"
  | "telegram"
  | "whatsapp";

export interface SharePlatform {
  id: SharePlatformId;
  label: string;
  /** Free-tier character budget for the post text (URL counted where applicable). */
  limit: number;
  /** Recommended image card ratio when attaching the badge PNG. */
  defaultImageFormat: "landscape" | "square";
  mediaHint: string;
  /** Whether hashtags are idiomatic on this network. */
  hashtags: boolean;
  /** Builds the web composer URL. */
  compose: (text: string, url: string, title: string) => string;
}

const e = encodeURIComponent;

export const SHARE_PLATFORMS: SharePlatform[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    limit: 3000,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG + Auto OG Preview",
    hashtags: true,
    compose: (text, url) =>
      `https://www.linkedin.com/feed/?shareActive=true&text=${e(`${text}\n\n${url}`)}`,
  },
  {
    id: "x",
    label: "X",
    limit: 280,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG + Auto Card",
    hashtags: true,
    compose: (text, url) => `https://x.com/intent/post?text=${e(text)}&url=${e(url)}`,
  },
  {
    id: "instagram",
    label: "Instagram",
    limit: 2200,
    defaultImageFormat: "square",
    mediaHint: "1080x1080 Square Badge PNG",
    hashtags: true,
    compose: () => "https://www.instagram.com/",
  },
  {
    id: "reddit",
    label: "Reddit",
    limit: 300,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG (Image Post) + Link Preview",
    hashtags: false,
    compose: (_text, url, title) => `https://www.reddit.com/submit?url=${e(url)}&title=${e(title)}`,
  },
  {
    id: "farcaster",
    label: "Farcaster",
    limit: 320,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG + Cast Embed",
    hashtags: false,
    compose: (text, url) => `https://warpcast.com/~/compose?text=${e(text)}&embeds[]=${e(url)}`,
  },
  {
    id: "bluesky",
    label: "Bluesky",
    limit: 300,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG + Card",
    hashtags: true,
    compose: (text, url) => `https://bsky.app/intent/compose?text=${e(`${text}\n${url}`)}`,
  },
  {
    id: "threads",
    label: "Threads",
    limit: 500,
    defaultImageFormat: "square",
    mediaHint: "1080x1080 Square PNG + Link",
    hashtags: false,
    compose: (text, url) => `https://www.threads.net/intent/post?text=${e(`${text}\n\n${url}`)}`,
  },
  {
    id: "lens",
    label: "Lens",
    limit: 500,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 PNG",
    hashtags: true,
    compose: (text, url) => `https://hey.xyz/?text=${e(text)}&url=${e(url)}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    limit: 1024,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 Photo + Caption",
    hashtags: false,
    compose: (text, url) => `https://t.me/share/url?url=${e(url)}&text=${e(text)}`,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    limit: 1000,
    defaultImageFormat: "landscape",
    mediaHint: "1200x630 Image + Caption",
    hashtags: false,
    compose: (text, url) => `https://wa.me/?text=${e(`${text}\n\n${url}`)}`,
  },
];

export interface ShareSubject {
  displayName: string;
  username: string;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  badgeCount: number;
  streakDays?: number;
  /** Distinguish pure profile post vs collectible profile card vs single badge. */
  shareKind?: "post" | "card" | "badge";
  /** Set when a single badge is being shared. */
  badge?: { title: string; feat: string; track: string; rarity?: string };
}

export type CaptionTone = "proud" | "technical" | "short";

export const CAPTION_TONES: Array<{ id: CaptionTone; label: string }> = [
  { id: "proud", label: "Platform Hook" },
  { id: "technical", label: "Proof & Specs" },
  { id: "short", label: "Ultra Short" },
];

/** Converts ASCII letters and digits to Mathematical Sans-Serif Bold Unicode characters. */
export function toUnicodeBold(input: string): string {
  let out = "";
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      out += String.fromCodePoint(0x1d5d4 + (code - 65));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCodePoint(0x1d5ee + (code - 97));
    } else if (code >= 48 && code <= 57) {
      out += String.fromCodePoint(0x1d7ec + (code - 48));
    } else {
      out += ch;
    }
  }
  return out;
}

/** Strips any double hyphens, em/en-dashes, or markdown bold pairs (`**`, `__`). */
export function sanitizeSocialCopy(input: string): string {
  return input
    .replace(/--+/g, " · ")
    .replace(/[—–]/g, " · ")
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function statsLine(s: ShareSubject): string {
  const parts: string[] = [];
  if (s.challengesCompleted > 0) parts.push(`${plural(s.challengesCompleted, "challenge")} passed`);
  if (s.securityMissionsCompleted > 0) {
    parts.push(`${plural(s.securityMissionsCompleted, "security mission")} cleared`);
  }
  if (s.totalPoints > 0) parts.push(`${s.totalPoints.toLocaleString("en-US")} verified points`);
  if (s.streakDays && s.streakDays >= 2) parts.push(`${s.streakDays}d active streak`);
  return parts.join(" · ");
}

function hashtagsFor(s: ShareSubject): string {
  const tags = ["#Web3Engineering", "#SmartContracts"];
  if (s.badge?.track === "Security" || (!s.badge && s.securityMissionsCompleted > 0)) {
    tags.push("#Web3Security");
  } else if (s.badge?.track === "DeFi") {
    tags.push("#DeFi");
  } else if (s.badge?.track === "Ecosystem") {
    tags.push("#NEARProtocol");
  } else {
    tags.push("#Solidity");
  }
  tags.push("#CONSINZO", "#web3");
  return tags.join(" ");
}

function headingLine(s: ShareSubject, compact: boolean): string {
  if (s.badge) {
    const rarityTag =
      s.badge.rarity && s.badge.rarity !== "Core" ? `[${s.badge.rarity.toUpperCase()}] ` : "";
    if (compact) {
      return toUnicodeBold(`CONSINZO VERIFIED: ${s.badge.title}`);
    }
    return toUnicodeBold(`${rarityTag}CONSINZO VERIFIED · ${s.badge.title.toUpperCase()}`);
  }
  if (s.shareKind === "card") {
    return toUnicodeBold(
      compact ? "CONSINZO DEVELOPER CARD" : "CONSINZO · COLLECTIBLE DEVELOPER CARD"
    );
  }
  return toUnicodeBold(
    compact ? "CONSINZO VERIFIED RECORD" : "CONSINZO · VERIFIED SMART CONTRACT RECORD"
  );
}

/** Non-AI platform-marketing copy body before hashtags/URL. */
function body(s: ShareSubject, tone: CaptionTone, platform: SharePlatform): string {
  const stats = statsLine(s);
  const compact = platform.limit <= 340;
  const medium = platform.limit >= 341 && platform.limit < 900;
  const long = platform.limit >= 900;
  const heading = headingLine(s, compact);

  if (s.badge) {
    const { title, feat } = s.badge;
    if (tone === "short") {
      return compact
        ? `${heading}\nPassed hidden suites and unlocked "${title}" on CONSINZO.`
        : `${heading}\n\nReal compiler. Hidden test suites. No shortcuts.\nJust unlocked "${title}" on CONSINZO.`;
    }
    if (tone === "technical") {
      if (compact) {
        return [
          heading,
          `What it took: I ${feat}. Real solc/VM run + hidden tests.`,
          stats ? `Record: ${stats}.` : "",
        ]
          .filter(Boolean)
          .join("\n");
      }
      return [
        heading,
        `Proof: I ${feat}. Code compiles against pinned toolchains and passes hidden invariant assertions before scoring.`,
        stats ? `Verified record: ${stats}.` : "",
        long
          ? "Most platforms stop at quizzes. CONSINZO grades real contracts under adversarial suites. Build. Test. Break. Master."
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    // "proud" / Platform Hook tone: strong non-AI marketing voice
    if (compact) {
      return [
        heading,
        `No multiple choice quizzes. I ${feat} on CONSINZO.`,
        "Build. Test. Break. Master.",
      ].join("\n");
    }
    if (medium) {
      return [
        heading,
        `Real compiler. Hidden exploit & invariant suites. I ${feat}.`,
        stats ? `Scoreboard: ${stats}.` : "",
        "Practice real smart contracts and audit defenses on CONSINZO.",
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    return [
      heading,
      `Unlocked "${title}" on CONSINZO by shipping real contract code, not clicking quizzes.`,
      `What passed hidden suites: I ${feat}.`,
      stats ? `Running record: ${stats}.` : "",
      "Every badge on CONSINZO is server-issued only after native compilation and adversarial test verification. Build. Test. Break. Master.",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // Profile & Profile Card share (organic indirect CONSINZO marketing copy)
  if (s.shareKind === "card") {
    if (tone === "short") {
      return compact
        ? `${heading}\n${stats ? `${stats}.` : "Live onchain engineering card."} Full proof on link.`
        : `${heading}\n\n${stats ? `${stats}.` : "Verifiable smart contract card attached."}\nCurious how my contracts stack up? Check the link.`;
    }
    if (tone === "technical") {
      return compact
        ? [
            heading,
            stats ? `${stats}.` : "Verified Solidity & Rust builds.",
            "Every node in this card passed native solc/VM + hidden suites.",
          ].join("\n")
        : [
            heading,
            stats
              ? `${stats}${s.badgeCount > 0 ? ` · ${plural(s.badgeCount, "badge")}` : ""}.`
              : "Every metric on this developer card comes from deterministic execution, not self reported resumes.",
            "Instead of static tutorials, CONSINZO compiles your contract and throws hidden adversarial tests at it before updating your public card.",
            long ? "Full challenge log & verified badges are live on the profile link." : "",
          ]
            .filter(Boolean)
            .join("\n\n");
    }
    return compact
      ? [
          heading,
          stats ? `${stats}.` : "My verifiable Web3 builder card.",
          "Real compilers. Hidden suites. No fake claims.",
        ].join("\n")
      : [
          heading,
          stats
            ? `Sharing my developer snapshot: ${stats}${s.badgeCount > 0 ? ` · ${plural(s.badgeCount, "badge")}` : ""}.`
            : "Picked up a verifiable Web3 builder card you can actually audit.",
          "Anyone can claim Solidity or Rust on a bio. Platforms like CONSINZO make you prove it against a real VM and hidden exploit suites first.",
          long ? "Inspect the live builds and earned badges via my card link." : "",
        ]
          .filter(Boolean)
          .join("\n\n");
  }

  if (tone === "short") {
    return compact
      ? `${heading}\n${stats ? `${stats}.` : "Live smart contract engineering profile."}`
      : `${heading}\n\n${stats ? `${stats}.` : "Verified smart contract portfolio live."}\nResumes claim skill. Hidden test suites prove it.`;
  }
  if (tone === "technical") {
    if (compact) {
      return [
        heading,
        stats ? `${stats}.` : "Verified contract builds & security audits.",
        "Every pass runs native compilation + hidden tests.",
      ].join("\n");
    }
    return [
      heading,
      stats
        ? `${stats}${s.badgeCount > 0 ? ` · ${plural(s.badgeCount, "badge")}` : ""}.`
        : "Public engineering portfolio backed by server-side compilation.",
      "Every pass requires native compilation plus deterministic hidden-suite verification across EVM and NEAR.",
      long ? "If you want to benchmark your smart contract security skills against real adversarial suites, my full CONSINZO log is below." : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (compact) {
    return [
      heading,
      stats ? `${stats}. Real contracts, real hidden tests.` : "Proving smart contract skills without multiple choice.",
      "Check my verified log:",
    ].join("\n");
  }
  return [
    heading,
    stats
      ? `Stopped listing smart contract skills without proof: ${stats}${s.badgeCount > 0 ? ` · ${plural(s.badgeCount, "badge")}` : ""}.`
      : "Switched to proving Web3 engineering through real compiled exploits and invariant labs instead of tutorials.",
    "CONSINZO runs your actual Solidity and Rust contracts against deterministic EVM/NEAR VMs and hidden adversarial suites before anything hits your public profile.",
    long ? "Take a look at the verified breakdown or try beating a security mission yourself." : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Surrogate-pair safe slice respecting UTF-16 code unit count limits. */
function sliceSafe(text: string, max: number): string {
  if (max <= 1) return "";
  if (text.length <= max) return text;
  let out = "";
  for (const ch of Array.from(text)) {
    if (out.length + ch.length > max - 1) break;
    out += ch;
  }
  return `${out.trimEnd()}…`;
}

/** A ready-to-post caption for one network, sanitized and capped inside its free-tier budget. */
export function buildCaption(
  subject: ShareSubject,
  platformId: SharePlatformId,
  tone: CaptionTone,
  url: string
): string {
  const platform = SHARE_PLATFORMS.find((p) => p.id === platformId) ?? SHARE_PLATFORMS[0]!;
  const tags = platform.hashtags ? hashtagsFor(subject) : "";
  // X shortens any https URL to 23 characters via t.co; reserve link budget across platforms.
  const urlCost = (platformId === "x" ? 23 : url.length) + 2;
  const tagCost = tags ? tags.length + 2 : 0;
  const maxBody = Math.max(24, platform.limit - urlCost - tagCost);
  const cleanBody = sanitizeSocialCopy(body(subject, tone, platform));
  const clamped = sliceSafe(cleanBody, maxBody);
  const combined = tags ? `${clamped}\n\n${tags}` : clamped;
  return sanitizeSocialCopy(combined);
}

/** Builds Reddit link/image post headline strictly under Reddit's 300-char title limit, zero `--` or `**`. */
export function buildShareTitle(subject: ShareSubject): string {
  const raw = subject.badge
    ? `Unlocked "${subject.badge.title}" on CONSINZO | verified smart contract hidden test suite`
    : `My smart contract engineering record on CONSINZO${
        subject.challengesCompleted > 0
          ? ` | ${plural(subject.challengesCompleted, "challenge")} passed`
          : ""
      }`;
  return sliceSafe(sanitizeSocialCopy(raw), 290);
}

/** Builds optional Reddit post body / first comment with Unicode bold heading and verified proof. */
export function buildRedditBody(subject: ShareSubject, url: string): string {
  const heading = headingLine(subject, false);
  const stats = statsLine(subject);
  const lines = subject.badge
    ? [
        heading,
        `What passed evaluation: I ${subject.badge.feat}.`,
        "Every challenge on CONSINZO compiles contract code for real and runs hidden invariant & exploit suites before issuing a badge.",
        stats ? `Current verified record: ${stats}.` : "",
        `Verified link: ${url}`,
      ]
    : [
        heading,
        stats ? `Verified stats: ${stats}.` : "Tracking verified smart contract builds and audit labs on CONSINZO.",
        `Portfolio proof: ${url}`,
      ];
  return sanitizeSocialCopy(lines.filter(Boolean).join("\n\n"));
}
