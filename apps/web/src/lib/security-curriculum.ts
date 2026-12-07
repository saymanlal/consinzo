import { normalizeDifficulty, type DifficultyTier } from "@/lib/difficulty";

export interface SecurityTrack {
  id: string;
  title: string;
  ecosystem: string;
  summary: string;
  keyClasses: string[];
  matchTags: string[];
}

export const SECURITY_TRACKS: readonly SecurityTrack[] = [
  {
    id: "evm-reentrancy-state",
    title: "Reentrancy",
    ecosystem: "EVM / Solidity",
    summary:
      "A contract is called again before it finishes its first job, so money can be taken twice.",
    keyClasses: ["CEI violations", "Read-only reentrancy", "ERC-777/callback hooks"],
    matchTags: ["reentrancy"],
  },
  {
    id: "access-control-signatures",
    title: "Access Control & Signatures",
    ecosystem: "EVM / Multi-Chain",
    summary:
      "Who is allowed to do what. Bugs here let the wrong person act as the owner or reuse a signature.",
    keyClasses: ["tx.origin", "ecrecover(0)", "Signature replay", "Initializer takeover"],
    matchTags: ["access-control", "signature", "ecdsa", "eip712", "initializer"],
  },
  {
    id: "defi-oracles-flashloans",
    title: "Prices & Money Math",
    ecosystem: "EVM / DeFi",
    summary:
      "Attacks that trick a contract about a price, or profit from rounding errors and huge instant loans.",
    keyClasses: ["Spot oracle manipulation", "Flash loans", "Donation/inflation attack", "Precision loss"],
    matchTags: ["oracle", "flash-loan", "precision", "donation", "slippage"],
  },
  {
    id: "proxy-upgradeability",
    title: "Upgradeable Contracts",
    ecosystem: "EVM / Proxies",
    summary:
      "Contracts whose code can be swapped later. Bugs here let an attacker take over the swap itself.",
    keyClasses: ["Storage collision", "UUPS auth", "Selector clash", "Metamorphic codehash"],
    matchTags: ["delegatecall", "proxy", "uups", "upgrade"],
  },
  {
    id: "cross-chain-non-evm",
    title: "Bridges & Other Chains",
    ecosystem: "NEAR / Solana / Cross-Chain",
    summary:
      "Bugs in messages sent between blockchains, and mistakes about who really made a call on NEAR.",
    keyClasses: ["Predecessor vs signer", "Callback rollback", "Bridge message validation"],
    matchTags: ["cross-chain", "bridge", "near", "solana"],
  },
  {
    id: "logic-accounting",
    title: "Logic & Accounting",
    ecosystem: "EVM / Solidity",
    summary:
      "Small mistakes in ordinary code: a wrong comparison, an unchecked result, a count that is off by one.",
    keyClasses: ["Off-by-one", "Unchecked return values", "Weak randomness", "Front-running"],
    matchTags: [
      "governance",
      "commit-reveal",
      "unchecked-call",
      "staking",
      "randomness",
      "permit",
      "off-by-one",
      "dos",
      "timestamp",
      "fee-on-transfer",
      "msg-value",
      "merkle-tree",
      "arbitrary-call",
      "metamorphic-contract",
      "downcast",
      "order-replay",
    ],
  },
];

/** The first topic a mission belongs to, used as its "vulnerability class" on the board. */
export function securityTrackFor(mission: {
  slug: string;
  title: string;
  ecosystem: string;
  tags: readonly string[];
}): SecurityTrack | undefined {
  const hay = `${mission.slug} ${mission.title} ${mission.ecosystem} ${mission.tags.join(" ")}`.toLowerCase();
  return SECURITY_TRACKS.find((track) => track.matchTags.some((tag) => hay.includes(tag)));
}

/**
 * Severity on the board is a label for how hard the mission is, not a damage estimate:
 * each of the six difficulty levels maps to one of four severities.
 */
export type SeverityId = "critical" | "high" | "medium" | "low";

export interface SeverityLevel {
  id: SeverityId;
  label: string;
  /** The difficulty levels that carry this severity, as shown to the reader. */
  levels: string;
  color: string;
}

export const SEVERITY_LEVELS: readonly SeverityLevel[] = [
  { id: "low", label: "Low", levels: "Beginner and Easy", color: "#22c55e" },
  { id: "medium", label: "Medium", levels: "Normal", color: "#eab308" },
  { id: "high", label: "High", levels: "Intermediate", color: "#f97316" },
  { id: "critical", label: "Critical", levels: "Hard and Legend", color: "#f43f5e" },
];

const SEVERITY_BY_TIER: Record<DifficultyTier, SeverityId> = {
  beginner: "low",
  easy: "low",
  normal: "medium",
  intermediate: "high",
  hard: "critical",
  legend: "critical",
};

export function severityForDifficulty(difficulty: string | null | undefined): SeverityLevel {
  const id = SEVERITY_BY_TIER[normalizeDifficulty(difficulty)];
  return SEVERITY_LEVELS.find((level) => level.id === id)!;
}

export interface SimulatedBountyProgram {
  id: string;
  name: string;
  missionSlug: string;
  ecosystem: string;
  inScope: string[];
  outOfScope: string[];
  rulesOfEngagement: string;
}

export const SIMULATED_BOUNTY_PROGRAMS: readonly SimulatedBountyProgram[] = [
  {
    id: "bounty-vault-reentrancy",
    name: "Aegis Vault Protocol",
    missionSlug: "reentrancy-vault-defense",
    ecosystem: "ethereum-evm",
    inScope: ["src/Vault.sol — deposit(), withdraw(), emergencyWithdraw()"],
    outOfScope: ["Gas optimizations without fund loss", "Third-party mock tokens"],
    rulesOfEngagement:
      "Show the attack working in the sandbox, then write the smallest fix that passes every test.",
  },
  {
    id: "bounty-oracle-twap",
    name: "Horizon Lending Oracle Guard",
    missionSlug: "spot-oracle-manipulation",
    ecosystem: "ethereum-evm",
    inScope: ["src/PriceConsumer.sol — collateral valuation & spot reserve reads"],
    outOfScope: ["Centralized admin key compromise"],
    rulesOfEngagement:
      "Show how the price can be pushed within one block, then fix it by using an average price over time.",
  },
  {
    id: "bounty-near-predecessor",
    name: "Aurora Relay Vault",
    missionSlug: "near-signer-predecessor-bypass",
    ecosystem: "near",
    inScope: ["src/Vault.ts — authorization checks using signer vs predecessor"],
    outOfScope: ["NEAR runtime protocol-level bugs"],
    rulesOfEngagement:
      "Show how a middle contract can pose as the user, then fix the check so it looks at the direct caller.",
  },
];

export const AUTHORIZED_BOUNTY_DIRECTORIES = [
  {
    name: "Ethereum Foundation Bug Bounty",
    url: "https://ethereum.org/en/bug-bounty/",
    focus: "Core Ethereum clients, Consensus & Execution specs, Solidity compiler",
  },
  {
    name: "Immunefi",
    url: "https://immunefi.com/explore/",
    focus: "Smart contract, DeFi, and L1/L2 protocol bug bounties with verified scopes",
  },
  {
    name: "Code4rena",
    url: "https://code4rena.com/",
    focus: "Competitive smart contract security audits and public finding reports",
  },
  {
    name: "Sherlock",
    url: "https://audits.sherlock.xyz/contests",
    focus: "Protocol audit contests and security review competitions",
  },
] as const;

export const VULNERABILITY_WORKFLOW_STEPS = [
  "Read what is in scope and think about what could go wrong",
  "Find what is valuable and who is trusted with it",
  "Make the bug happen in a safe sandbox",
  "Write the smallest proof and work out the damage",
  "Fix it and add a test so it cannot come back",
  "Report it privately to the project owners",
] as const;
