export type SupportLevel = 0 | 1 | 2 | 3 | 4 | 5;

export const SUPPORT_LEVEL_LABELS: Record<SupportLevel, { name: string; description: string }> = {
  0: {
    name: "Reference Only",
    description: "Ecosystem metadata, official toolchain versions, and reference links only.",
  },
  1: {
    name: "Editor Support",
    description: "Monaco syntax highlighting and file templates; no local or remote execution.",
  },
  2: {
    name: "Compilation Support",
    description: "Verified compiler integration with diagnostic reporting.",
  },
  3: {
    name: "Execution Support",
    description: "Real contract deployment and public test suite execution.",
  },
  4: {
    name: "Automated Evaluation",
    description: "Automated scoring with server-isolated hidden evaluation tests.",
  },
  5: {
    name: "Competition-Ready",
    description: "Hardened isolation, deterministic scoring, and live contest readiness.",
  },
};

export interface ToolchainSpec {
  id: string;
  name: string;
  pinnedVersion: string;
  language: string;
  cliCommand?: string;
  verifiedAt: string;
}

export interface EcosystemCapabilities {
  editorSyntax: boolean;
  browserCompile: boolean;
  browserExecute: boolean;
  localCliCompile: boolean;
  localCliTest: boolean;
  remoteHiddenEval: boolean;
  competitionIsolated: boolean;
}

export interface EcosystemRecord {
  id:
    | "ethereum-evm"
    | "bnb"
    | "base"
    | "arbitrum"
    | "tron"
    | "solana"
    | "sui"
    | "aptos"
    | "stellar"
    | "starknet"
    | "cardano"
    | "near"
    | "cosmos"
    | "algorand"
    | "tezos";
  name: string;
  shortName: string;
  adapterId: string;
  supportLevel: SupportLevel;
  primaryLanguages: string[];
  toolchains: ToolchainSpec[];
  capabilities: EcosystemCapabilities;
  sharedInfrastructureGroup?: string;
  architectureNotes: string;
  officialDocsUrl: string;
}

export const ECOSYSTEM_REGISTRY: readonly EcosystemRecord[] = [
  {
    id: "ethereum-evm",
    name: "Ethereum / EVM",
    shortName: "EVM",
    adapterId: "evm-foundry-solc",
    supportLevel: 4,
    primaryLanguages: ["Solidity", "Vyper", "Yul"],
    toolchains: [
      {
        id: "solc",
        name: "Solidity Compiler (solc)",
        pinnedVersion: "0.8.28",
        language: "Solidity",
        cliCommand: "solc --version",
        verifiedAt: "2026-11-26",
      },
      {
        id: "foundry",
        name: "Foundry (forge / anvil / cast)",
        pinnedVersion: "0.3.0+",
        language: "Solidity",
        cliCommand: "forge --version",
        verifiedAt: "2026-11-26",
      },
      {
        id: "ethereumjs-vm",
        name: "EthereumJS EVM (In-Process / Worker)",
        pinnedVersion: "7.x",
        language: "Solidity",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: true,
      browserExecute: true,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    sharedInfrastructureGroup: "evm-compatible",
    architectureNotes:
      "Primary Phase 1 ecosystem. Compiles Solidity via official solc and executes Foundry-compatible Solidity test suites via EthereumJS EVM or native forge.",
    officialDocsUrl: "https://docs.soliditylang.org/",
  },
  {
    id: "bnb",
    name: "BNB Smart Chain",
    shortName: "BNB",
    adapterId: "evm-foundry-solc",
    supportLevel: 4,
    primaryLanguages: ["Solidity"],
    toolchains: [
      {
        id: "solc",
        name: "Solidity Compiler (solc)",
        pinnedVersion: "0.8.28",
        language: "Solidity",
        cliCommand: "solc --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: true,
      browserExecute: true,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    sharedInfrastructureGroup: "evm-compatible",
    architectureNotes:
      "EVM-compatible L1 (BEP-20 / BSC). Compiles Solidity via solc and executes test suites on EthereumJS EVM.",
    officialDocsUrl: "https://docs.bnbchain.org/",
  },
  {
    id: "base",
    name: "Base",
    shortName: "BASE",
    adapterId: "evm-foundry-solc",
    supportLevel: 4,
    primaryLanguages: ["Solidity"],
    toolchains: [
      {
        id: "solc",
        name: "Solidity Compiler (solc)",
        pinnedVersion: "0.8.28",
        language: "Solidity",
        cliCommand: "solc --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: true,
      browserExecute: true,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    sharedInfrastructureGroup: "evm-compatible",
    architectureNotes:
      "OP Stack Ethereum L2. Compiles Solidity via solc and executes test suites on EthereumJS EVM.",
    officialDocsUrl: "https://docs.base.org/",
  },
  {
    id: "arbitrum",
    name: "Arbitrum",
    shortName: "ARB",
    adapterId: "evm-foundry-solc",
    supportLevel: 4,
    primaryLanguages: ["Solidity", "Rust"],
    toolchains: [
      {
        id: "solc",
        name: "Solidity Compiler (solc)",
        pinnedVersion: "0.8.28",
        language: "Solidity",
        cliCommand: "solc --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: true,
      browserExecute: true,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    sharedInfrastructureGroup: "evm-compatible",
    architectureNotes:
      "Arbitrum Nitro optimistic rollup (EVM + Stylus). Compiles Solidity via solc and executes test suites on EthereumJS EVM.",
    officialDocsUrl: "https://docs.arbitrum.io/",
  },
  {
    id: "tron",
    name: "TRON",
    shortName: "TRX",
    adapterId: "evm-foundry-solc",
    supportLevel: 4,
    primaryLanguages: ["Solidity"],
    toolchains: [
      {
        id: "solc",
        name: "Solidity Compiler (solc / TVM)",
        pinnedVersion: "0.8.28",
        language: "Solidity",
        cliCommand: "solc --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: true,
      browserExecute: true,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    sharedInfrastructureGroup: "evm-compatible",
    architectureNotes:
      "TVM (TRON Virtual Machine) Solidity-compatible chain (TRC-20 / TRC-721). Compiles Solidity via solc and executes test suites on EthereumJS EVM.",
    officialDocsUrl: "https://developers.tron.network/",
  },
  {
    id: "solana",
    name: "Solana",
    shortName: "SOL",
    adapterId: "solana-anchor-adapter",
    supportLevel: 3,
    primaryLanguages: ["Rust"],
    toolchains: [
      {
        id: "anchor",
        name: "Anchor / Solana Rust",
        pinnedVersion: "0.30.1",
        language: "Rust",
        cliCommand: "anchor --version",
        verifiedAt: "2026-11-30",
      },
      {
        id: "solana-cli",
        name: "Agave / Solana CLI",
        pinnedVersion: "2.0.x",
        language: "Rust",
        cliCommand: "solana --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    architectureNotes:
      "Account-based Sealevel runtime in Rust/Anchor. Evaluated via deterministic Rust syntax & behavioral contract-logic runner.",
    officialDocsUrl: "https://solana.com/docs",
  },
  {
    id: "stellar",
    name: "Stellar (Soroban)",
    shortName: "XLM",
    adapterId: "stellar-soroban-adapter",
    supportLevel: 3,
    primaryLanguages: ["Rust"],
    toolchains: [
      {
        id: "soroban-sdk",
        name: "Stellar CLI / Soroban Rust SDK",
        pinnedVersion: "21.x",
        language: "Rust",
        cliCommand: "stellar --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    architectureNotes:
      "Soroban WebAssembly smart contracts in Rust (#[contract] / #[contractimpl]). Evaluated via deterministic Rust syntax & behavioral contract-logic runner.",
    officialDocsUrl: "https://developers.stellar.org/docs/build/smart-contracts",
  },
  {
    id: "sui",
    name: "Sui",
    shortName: "SUI",
    adapterId: "sui-move-adapter",
    supportLevel: 0,
    primaryLanguages: ["Move"],
    toolchains: [
      {
        id: "sui-cli",
        name: "Sui CLI",
        pinnedVersion: "1.37.x",
        language: "Move",
        cliCommand: "sui --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: false,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes:
      "Object-centric Move model (distinct adapter from Aptos Move; never shared with Aptos execution).",
    officialDocsUrl: "https://docs.sui.io/",
  },
  {
    id: "aptos",
    name: "Aptos",
    shortName: "APT",
    adapterId: "aptos-move-adapter",
    supportLevel: 3,
    primaryLanguages: ["Move"],
    toolchains: [
      {
        id: "aptos-cli",
        name: "Aptos Move CLI",
        pinnedVersion: "4.x",
        language: "Move",
        cliCommand: "aptos --version",
        verifiedAt: "2026-11-30",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    architectureNotes:
      "Account-resource Move model (distinct execution adapter from Sui Move). Evaluated via deterministic Move syntax & behavioral contract-logic runner.",
    officialDocsUrl: "https://aptos.dev/",
  },
  {
    id: "starknet",
    name: "Starknet",
    shortName: "STRK",
    adapterId: "starknet-cairo-adapter",
    supportLevel: 0,
    primaryLanguages: ["Cairo"],
    toolchains: [
      {
        id: "scarb",
        name: "Scarb & Starknet Foundry",
        pinnedVersion: "2.8.x",
        language: "Cairo",
        cliCommand: "scarb --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: false,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes: "Validity-rollup Cairo VM ecosystem. Planned for Phase 4.",
    officialDocsUrl: "https://docs.starknet.io/",
  },
  {
    id: "cardano",
    name: "Cardano",
    shortName: "ADA",
    adapterId: "cardano-aiken-adapter",
    supportLevel: 0,
    primaryLanguages: ["Aiken", "Plutus"],
    toolchains: [
      {
        id: "aiken",
        name: "Aiken CLI",
        pinnedVersion: "1.1.x",
        language: "Aiken",
        cliCommand: "aiken --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: false,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes: "Extended UTXO (eUTXO) validator model. Planned for Phase 4.",
    officialDocsUrl: "https://aiken-lang.org/",
  },
  {
    id: "near",
    name: "NEAR",
    shortName: "NEAR",
    adapterId: "near-ts-vm-adapter",
    supportLevel: 3,
    primaryLanguages: ["TypeScript", "JavaScript", "Rust"],
    toolchains: [
      {
        id: "near-ts-vm",
        name: "NEAR JS/TS TypeCheck & VM Harness",
        pinnedVersion: "near-sdk-js-shim / TS 5.9",
        language: "TypeScript",
        cliCommand: "node --version && tsc --version",
        verifiedAt: "2026-11-27",
      },
      {
        id: "cargo-near",
        name: "cargo-near",
        pinnedVersion: "0.13.x",
        language: "Rust",
        cliCommand: "cargo near --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: true,
      localCliTest: true,
      remoteHiddenEval: true,
      competitionIsolated: false,
    },
    architectureNotes:
      "Sharded WebAssembly async-call model. TypeScript near-sdk-js contract execution via deterministic Node VM runner; Rust cargo-near deferred.",
    officialDocsUrl: "https://docs.near.org/",
  },
  {
    id: "cosmos",
    name: "Cosmos",
    shortName: "ATOM",
    adapterId: "cosmos-cosmwasm-adapter",
    supportLevel: 1,
    primaryLanguages: ["Rust"],
    toolchains: [
      {
        id: "cosmwasm",
        name: "CosmWasm / cw-multi-test",
        pinnedVersion: "2.1.x",
        language: "Rust",
        cliCommand: "cargo --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: true,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes:
      "Actor-model CosmWasm contracts over IBC. Distinct adapter from NEAR.",
    officialDocsUrl: "https://docs.cosmwasm.com/",
  },
  {
    id: "algorand",
    name: "Algorand",
    shortName: "ALGO",
    adapterId: "algorand-algokit-adapter",
    supportLevel: 0,
    primaryLanguages: ["TEAL", "PyTeal", "Python"],
    toolchains: [
      {
        id: "algokit",
        name: "AlgoKit CLI",
        pinnedVersion: "2.4.x",
        language: "Python",
        cliCommand: "algokit --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: false,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes: "AVM stateful & stateless smart contracts. Planned for Phase 4.",
    officialDocsUrl: "https://developer.algorand.org/",
  },
  {
    id: "tezos",
    name: "Tezos",
    shortName: "XTZ",
    adapterId: "tezos-ligo-adapter",
    supportLevel: 0,
    primaryLanguages: ["Michelson", "SmartPy", "LIGO"],
    toolchains: [
      {
        id: "ligo",
        name: "LIGO Compiler",
        pinnedVersion: "1.9.x",
        language: "LIGO",
        cliCommand: "ligo --version",
        verifiedAt: "2026-11-26",
      },
    ],
    capabilities: {
      editorSyntax: false,
      browserCompile: false,
      browserExecute: false,
      localCliCompile: false,
      localCliTest: false,
      remoteHiddenEval: false,
      competitionIsolated: false,
    },
    architectureNotes: "Formal-verification-oriented Michelson stack VM. Planned for Phase 4.",
    officialDocsUrl: "https://tezos.com/developers/",
  },
] as const;

export function getEcosystemById(id: string): EcosystemRecord | undefined {
  return ECOSYSTEM_REGISTRY.find((eco) => eco.id === id);
}

export function getSupportedExecutionEcosystems(): EcosystemRecord[] {
  return ECOSYSTEM_REGISTRY.filter((eco) => eco.supportLevel >= 3);
}

export * from "./languages";
export * from "./capabilities";

