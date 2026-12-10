import { getAcademyCourseBySlug } from "./academy";
import { resolveCourseCredentialBadgeMeta } from "./certificate-themes";

export type AchievementIcon =
  | "check"
  | "coins"
  | "shield"
  | "landmark"
  | "swords"
  | "trophy"
  | "braces"
  | "star"
  | "flame"
  | "zap"
  | "crown"
  | "gem"
  | "sparkles"
  | "target"
  | "layers";

export type AchievementRarity = "Core" | "Rare" | "Epic" | "Streak" | "Legend";

export type AchievementTrack =
  | "Milestone"
  | "Engineering"
  | "Security"
  | "DeFi"
  | "Competition"
  | "Ecosystem"
  | "Community"
  | "Streak"
  | "Mastery";

export interface AchievementMeta {
  id: string;
  title: string;
  description: string;
  /** Short line used in share captions: what the holder actually did. */
  feat: string;
  /** Concise unlock condition shown in badge inspection. */
  criteria: string;
  icon: AchievementIcon;
  /** Primary & secondary metallic/foil gradient stops. */
  colors: [string, string];
  /** Tertiary prismatic highlight stop for Rare/Legend holographic rim. */
  foilColor: string;
  rarity: AchievementRarity;
  track: AchievementTrack;
  /** Serialized collector stamp prefix on crest & PNG export. */
  code: string;
}

export const RARITY_ORDER: Record<AchievementRarity, number> = {
  Legend: 5,
  Streak: 4,
  Epic: 3,
  Rare: 2,
  Core: 1,
};

export const ACHIEVEMENT_CATALOG: Record<string, AchievementMeta> = {
  "first-verified-pass": {
    id: "first-verified-pass",
    title: "First Verified Pass",
    description: "Passed all public and hidden evaluation tests on an engineering challenge.",
    feat: "passed my first smart contract challenge against public and hidden test suites",
    criteria: "Pass 1 verified challenge",
    icon: "check",
    colors: ["#34d399", "#22d3ee"],
    foilColor: "#a7f3d0",
    rarity: "Core",
    track: "Milestone",
    code: "CZ-M01",
  },
  "contest-competitor": {
    id: "contest-competitor",
    title: "Contest Competitor",
    description: "Registered and scored in a timed CONSINZO engineering competition.",
    feat: "scored in a timed smart contract engineering competition",
    criteria: "Score > 0 in an active contest",
    icon: "trophy",
    colors: ["#a78bfa", "#ec4899"],
    foilColor: "#f5d0fe",
    rarity: "Core",
    track: "Competition",
    code: "CZ-C02",
  },
  "token-minter": {
    id: "token-minter",
    title: "ERC-20 Craftsperson",
    description: "Built a deterministic fungible token vault passing allowance and supply tests.",
    feat: "shipped a verified ERC-20 token vault implementation",
    criteria: "Pass ERC-20 Token Vault",
    icon: "coins",
    colors: ["#38bdf8", "#0284c7"],
    foilColor: "#bae6fd",
    rarity: "Core",
    track: "Engineering",
    code: "CZ-M02",
  },
  "security-spotter": {
    id: "security-spotter",
    title: "Exploit Spotter",
    description: "Defended a vulnerable smart contract against a live exploit vector.",
    feat: "patched my first exploit vector under adversarial tests",
    criteria: "Pass any Security Arena mission",
    icon: "shield",
    colors: ["#f43f5e", "#fb7185"],
    foilColor: "#fecdd3",
    rarity: "Core",
    track: "Security",
    code: "CZ-M03",
  },
  "protocol-apprentice": {
    id: "protocol-apprentice",
    title: "Protocol Apprentice",
    description: "Completed a core DeFi or DAO governance smart contract challenge.",
    feat: "passed a core DeFi or protocol governance challenge",
    criteria: "Pass any DeFi / Protocol track challenge",
    icon: "landmark",
    colors: ["#2dd4bf", "#0d9488"],
    foilColor: "#99f6e4",
    rarity: "Core",
    track: "DeFi",
    code: "CZ-M04",
  },
  "early-explorer": {
    id: "early-explorer",
    title: "Category Explorer",
    description: "Verified solutions across 3 or more distinct engineering categories.",
    feat: "cleared verified challenges across 3+ distinct protocol categories",
    criteria: "Pass 3 distinct challenge categories",
    icon: "layers",
    colors: ["#818cf8", "#4f46e5"],
    foilColor: "#c7d2fe",
    rarity: "Core",
    track: "Engineering",
    code: "CZ-M05",
  },
  "near-starter": {
    id: "near-starter",
    title: "NEAR Chain Builder",
    description: "Compiled and passed your first NEAR TypeScript smart contract suite.",
    feat: "shipped my first NEAR TypeScript contract via VM tests",
    criteria: "Pass any NEAR challenge",
    icon: "braces",
    colors: ["#10b981", "#059669"],
    foilColor: "#6ee7b7",
    rarity: "Core",
    track: "Ecosystem",
    code: "CZ-M06",
  },
  "social-connector": {
    id: "social-connector",
    title: "Verified Networker",
    description: "Connected developer identity (GitHub or Wallet) and active profile bio.",
    feat: "set up a verified CONSINZO engineering identity with linked socials",
    criteria: "Link GitHub/Wallet + Bio on profile",
    icon: "star",
    colors: ["#a78bfa", "#6366f1"],
    foilColor: "#ddd6fe",
    rarity: "Core",
    track: "Community",
    code: "CZ-C03",
  },
  "community-favorite": {
    id: "community-favorite",
    title: "Community Respect",
    description: "Earned 5+ reactions or followers from builders exploring your profile.",
    feat: "earned community respect and reactions from fellow protocol engineers",
    criteria: "Receive 5+ profile reactions or followers",
    icon: "sparkles",
    colors: ["#fb7185", "#f472b6"],
    foilColor: "#fbcfe8",
    rarity: "Rare",
    track: "Community",
    code: "CZ-R08",
  },
  "evm-token-architect": {
    id: "evm-token-architect",
    title: "Token Standard Architect",
    description: "Completed ERC-20 and ERC-721 engineering challenges with verified tests.",
    feat: "implemented ERC-20 and ERC-721 from scratch and passed hidden verification",
    criteria: "Pass ERC-20 Vault + ERC-721 Royalty NFT",
    icon: "coins",
    colors: ["#fbbf24", "#f97316"],
    foilColor: "#fde68a",
    rarity: "Rare",
    track: "Engineering",
    code: "CZ-R03",
  },
  "security-defender": {
    id: "security-defender",
    title: "Invariant Defender",
    description: "Identified and patched a critical smart contract vulnerability.",
    feat: "reproduced and patched a critical smart contract exploit",
    criteria: "Clear 1 Security Arena mission",
    icon: "shield",
    colors: ["#fb7185", "#a855f7"],
    foilColor: "#fecdd3",
    rarity: "Rare",
    track: "Security",
    code: "CZ-R04",
  },
  "defi-protocol-builder": {
    id: "defi-protocol-builder",
    title: "DeFi Protocol Architect",
    description: "Completed Constant Product AMM and ERC-4626 Yield Vault challenges.",
    feat: "built a constant-product AMM and an ERC-4626 vault holding mathematical invariants",
    criteria: "Pass Constant Product AMM + ERC-4626 Vault",
    icon: "landmark",
    colors: ["#22d3ee", "#6366f1"],
    foilColor: "#bae6fd",
    rarity: "Rare",
    track: "DeFi",
    code: "CZ-R05",
  },
  "near-ts-architect": {
    id: "near-ts-architect",
    title: "NEAR TypeScript Engineer",
    description: "Completed NEAR Counter and NEAR Weighted DAO Voting challenges.",
    feat: "shipped NEAR smart contracts in TypeScript including weighted DAO governance",
    criteria: "Pass NEAR Counter + NEAR DAO Voting",
    icon: "braces",
    colors: ["#2dd4bf", "#84cc16"],
    foilColor: "#99f6e4",
    rarity: "Rare",
    track: "Ecosystem",
    code: "CZ-R06",
  },
  "zero-hint-purist": {
    id: "zero-hint-purist",
    title: "One-Shot Purist",
    description: "Scored 95 or higher on the very first evaluated submission of a challenge.",
    feat: "cleared a full hidden evaluation suite with 95+ points on the first attempt",
    criteria: "Score 95+ on Attempt #1",
    icon: "target",
    colors: ["#38bdf8", "#818cf8"],
    foilColor: "#e0f2fe",
    rarity: "Rare",
    track: "Engineering",
    code: "CZ-R07",
  },
  "cross-chain-polyglot": {
    id: "cross-chain-polyglot",
    title: "Cross-Chain Polyglot",
    description: "Shipped verified smart contracts on both Ethereum EVM (Solidity) and NEAR (TypeScript).",
    feat: "passed verified contract engineering suites across both EVM Solidity and NEAR TypeScript",
    criteria: "Pass EVM + NEAR challenges",
    icon: "layers",
    colors: ["#2dd4bf", "#3b82f6"],
    foilColor: "#a5f3fc",
    rarity: "Epic",
    track: "Ecosystem",
    code: "CZ-E08",
  },
  "security-arena-specialist": {
    id: "security-arena-specialist",
    title: "Security Arena Specialist",
    description: "Completed 5 or more validated Security Arena missions.",
    feat: "cleared 5+ exploit-and-patch security missions under hidden adversarial tests",
    criteria: "Clear 5+ Security Arena missions",
    icon: "swords",
    colors: ["#f43f5e", "#f59e0b"],
    foilColor: "#fda4af",
    rarity: "Epic",
    track: "Security",
    code: "CZ-E09",
  },
  "streak-spark-3": {
    id: "streak-spark-3",
    title: "3-Day Build Streak",
    description: "Maintained verified passing smart-contract commits across 3 consecutive UTC days.",
    feat: "held a 3-day streak of verified smart contract builds",
    criteria: "3 consecutive UTC days with a pass",
    icon: "flame",
    colors: ["#fb923c", "#ef4444"],
    foilColor: "#fed7aa",
    rarity: "Streak",
    track: "Streak",
    code: "CZ-S03",
  },
  "streak-iron-7": {
    id: "streak-iron-7",
    title: "7-Day Iron Streak",
    description: "Sustained a full 7-day unbroken streak of verified engineering passes.",
    feat: "maintained an unbroken 7-day streak shipping verified protocol code",
    criteria: "7 consecutive UTC days with a pass",
    icon: "zap",
    colors: ["#f59e0b", "#dc2626"],
    foilColor: "#fef08a",
    rarity: "Streak",
    track: "Streak",
    code: "CZ-S07",
  },
  "streak-inferno-30": {
    id: "streak-inferno-30",
    title: "30-Day Chain Inferno",
    description: "Unstoppable 30-day streak shipping server-verified smart contracts every single day.",
    feat: "locked in a rare 30-day unbroken daily streak of verified contract engineering",
    criteria: "30 consecutive UTC days with a pass",
    icon: "flame",
    colors: ["#fde047", "#f43f5e"],
    foilColor: "#fef9c3",
    rarity: "Streak",
    track: "Streak",
    code: "CZ-S30",
  },
  "course-concepts": {
    id: "course-concepts",
    title: "Concepts Track · No Code",
    description: "Completed every module and lesson of an Academy course (concepts track without coding challenges).",
    feat: "completed all modules and lessons of an Academy course on the No Code track",
    criteria: "Finish all lessons in any course",
    icon: "layers",
    colors: ["#38bdf8", "#0284c7"],
    foilColor: "#e0f2fe",
    rarity: "Core",
    track: "Mastery",
    code: "CZ-NC1",
  },
  "course-graduate": {
    id: "course-graduate",
    title: "Course Graduate",
    description: "Finished every lesson and practice challenge of an Academy course.",
    feat: "completed a full Academy course with verified practice challenges",
    criteria: "Complete 1 Academy course",
    icon: "layers",
    colors: ["#60a5fa", "#818cf8"],
    foilColor: "#dbeafe",
    rarity: "Core",
    track: "Mastery",
    code: "CZ-C01",
  },
  "course-scholar": {
    id: "course-scholar",
    title: "Academy Scholar",
    description: "Completed three Academy courses, each with its verified practice challenges.",
    feat: "completed three Academy courses with verified practice challenges",
    criteria: "Complete 3 Academy courses",
    icon: "star",
    colors: ["#818cf8", "#a78bfa"],
    foilColor: "#e0e7ff",
    rarity: "Rare",
    track: "Mastery",
    code: "CZ-C03",
  },
  "course-master": {
    id: "course-master",
    title: "Academy Master",
    description: "Completed five Academy courses across languages and blockchains.",
    feat: "completed five Academy courses across languages and blockchains",
    criteria: "Complete 5 Academy courses",
    icon: "crown",
    colors: ["#a78bfa", "#f472b6"],
    foilColor: "#f5d0fe",
    rarity: "Epic",
    track: "Mastery",
    code: "CZ-C05",
  },
  "bounty-hunter": {
    id: "bounty-hunter",
    title: "Bounty Hunter",
    description: "Closed three bug bounties on the Security board.",
    feat: "closed three bug bounties by finding and fixing real vulnerability classes",
    criteria: "Solve 3 bug bounties",
    icon: "target",
    colors: ["#f87171", "#fb923c"],
    foilColor: "#fee2e2",
    rarity: "Rare",
    track: "Security",
    code: "CZ-B03",
  },
  "legend-grand-auditor": {
    id: "legend-grand-auditor",
    title: "Grand Protocol Auditor",
    description: "Elite legend tier awarded for clearing 10+ Security Arena exploit and defense missions.",
    feat: "reached Grand Protocol Auditor by clearing 10+ live exploit and invariant missions",
    criteria: "Clear 10+ Security Arena missions",
    icon: "crown",
    colors: ["#facc15", "#a855f7"],
    foilColor: "#fef08a",
    rarity: "Legend",
    track: "Security",
    code: "CZ-L10",
  },
  "legend-10k-titan": {
    id: "legend-10k-titan",
    title: "10K Verified Titan",
    description: "Crossed 10,000 server-verified engineering points across hidden test evaluations.",
    feat: "crossed 10,000 verified engineering points across compiled hidden test evaluations",
    criteria: "Earn 10,000+ verified points",
    icon: "gem",
    colors: ["#e879f9", "#22d3ee"],
    foilColor: "#f5d0fe",
    rarity: "Legend",
    track: "Mastery",
    code: "CZ-L99",
  },
  "legend-consummate-architect": {
    id: "legend-consummate-architect",
    title: "Consummate Sovereign",
    description: "Hall-of-Fame Legend crest for passing 20+ verified challenges across protocols & security.",
    feat: "attained Consummate Sovereign after passing 20+ verified protocol & security challenges",
    criteria: "Pass 20+ verified challenges",
    icon: "sparkles",
    colors: ["#fef08a", "#06b6d4"],
    foilColor: "#ffffff",
    rarity: "Legend",
    track: "Mastery",
    code: "CZ-L00",
  },
};

export const ACHIEVEMENT_ORDER = Object.keys(ACHIEVEMENT_CATALOG);

export function getAchievementMeta(id: string): AchievementMeta {
  if (ACHIEVEMENT_CATALOG[id]) {
    return ACHIEVEMENT_CATALOG[id];
  }
  const courseBadge = resolveCourseCredentialBadgeMeta(id, (slug) => {
    const course = getAcademyCourseBySlug(slug);
    return course ? { title: course.title, language: course.language } : undefined;
  });
  if (courseBadge) {
    return courseBadge;
  }
  return {
    id,
    title: id,
    description: "Server-verified CONSINZO engineering milestone.",
    feat: "earned a server-verified engineering milestone",
    criteria: "Verified challenge evaluation",
    icon: "star",
    colors: ["#a1a1aa", "#52525b"],
    foilColor: "#e4e4e7",
    rarity: "Core",
    track: "Milestone",
    code: "CZ-VER",
  };
}
