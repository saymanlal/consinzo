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
    title: "Reentrancy & State Invariants",
    ecosystem: "EVM / Solidity",
    summary:
      "Single-function, cross-function, cross-contract, and read-only reentrancy across vaults and AMM pools.",
    keyClasses: ["CEI violations", "Read-only reentrancy", "ERC-777/callback hooks"],
    matchTags: ["reentrancy"],
  },
  {
    id: "access-control-signatures",
    title: "Access Control & Signature Verification",
    ecosystem: "EVM / Multi-Chain",
    summary:
      "tx.origin bypasses, unprotected initializers, ECDSA malleability, EIP-712 domain separation, and EIP-1271 spoofing.",
    keyClasses: ["tx.origin", "ecrecover(0)", "Signature replay", "Initializer takeover"],
    matchTags: ["access-control", "signature", "ecdsa", "eip712", "initializer"],
  },
  {
    id: "defi-oracles-flashloans",
    title: "DeFi Economic & Oracle Exploits",
    ecosystem: "EVM / DeFi",
    summary:
      "Spot-price oracle manipulation, flash-loan governance takeovers, first-depositor inflation, and precision rounding.",
    keyClasses: ["Spot oracle manipulation", "Flash loans", "Donation/inflation attack", "Precision loss"],
    matchTags: ["oracle", "flash-loan", "precision", "donation", "slippage"],
  },
  {
    id: "proxy-upgradeability",
    title: "Upgradeability & Delegatecall Storage",
    ecosystem: "EVM / Proxies",
    summary:
      "Storage slot collisions, uninitialized UUPS implementations, selector clashes, and caller-supplied delegatecall.",
    keyClasses: ["Storage collision", "UUPS auth", "Selector clash", "Metamorphic codehash"],
    matchTags: ["delegatecall", "proxy", "uups", "upgrade"],
  },
  {
    id: "cross-chain-non-evm",
    title: "Cross-Chain, NEAR & Non-EVM Security",
    ecosystem: "NEAR / Solana / Cross-Chain",
    summary:
      "Signer vs predecessor confusion on NEAR, Solana account ownership/signer checks, and bridge message replay.",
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
    name: "Aegis Vault Protocol (Simulation)",
    missionSlug: "reentrancy-vault-defense",
    ecosystem: "ethereum-evm",
    maxSimulatedBounty: "Critical: $50,000 (Simulated)",
    inScope: ["src/Vault.sol — deposit(), withdraw(), emergencyWithdraw()"],
    outOfScope: ["Gas optimizations without fund loss", "Third-party mock tokens"],
    rulesOfEngagement:
      "Local sandbox only. Submit a reproducible PoC and a minimal patch that passes all public & hidden invariants.",
  },
  {
    id: "bounty-oracle-twap",
    name: "Horizon Lending Oracle Guard (Simulation)",
    missionSlug: "spot-oracle-manipulation",
    ecosystem: "ethereum-evm",
    maxSimulatedBounty: "High: $25,000 (Simulated)",
    inScope: ["src/PriceConsumer.sol — collateral valuation & spot reserve reads"],
    outOfScope: ["Centralized admin key compromise"],
    rulesOfEngagement:
      "Demonstrate single-block price manipulation in the sandbox and remediate with TWAP / staleness bounds.",
  },
  {
    id: "bounty-near-predecessor",
    name: "Aurora Relay Vault (Simulation)",
    missionSlug: "near-signer-predecessor-bypass",
    ecosystem: "near",
    maxSimulatedBounty: "High: $15,000 (Simulated)",
    inScope: ["src/Vault.ts — authorization checks using signer vs predecessor"],
    outOfScope: ["NEAR runtime protocol-level bugs"],
    rulesOfEngagement:
      "Exploit cross-contract relay signer spoofing in the local NEAR runner and patch using predecessorAccountId.",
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
  "1. Read scope & build threat model",
  "2. Identify trust boundaries & assets",
  "3. Reproduce bug in local sandbox",
  "4. Write minimal PoC & assess impact",
  "5. Implement patch & regression tests",
  "6. Disclose responsibly to authorized owners",
] as const;
