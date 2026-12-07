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
];

export interface SimulatedBountyProgram {
  id: string;
  name: string;
  missionSlug: string;
  ecosystem: string;
  maxSimulatedBounty: string;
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
    maxSimulatedBounty: "Critical: $50,000 (pretend)",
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
    maxSimulatedBounty: "High: $25,000 (pretend)",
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
    maxSimulatedBounty: "High: $15,000 (pretend)",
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
  "1. Read what is in scope and think about what could go wrong",
  "2. Find what is valuable and who is trusted with it",
  "3. Make the bug happen in a safe sandbox",
  "4. Write the smallest proof and work out the damage",
  "5. Fix it and add a test so it cannot come back",
  "6. Report it privately to the project owners",
] as const;
