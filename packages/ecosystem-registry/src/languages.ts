export type LanguageClassification =
  | "native-contract"
  | "vm-compatible"
  | "wasm-target"
  | "dsl"
  | "zk-circuit"
  | "protocol-script"
  | "testing-sdk";

export const LANGUAGE_CLASSIFICATION_LABELS: Record<
  LanguageClassification,
  { label: string; description: string }
> = {
  "native-contract": {
    label: "Native Contract Language",
    description: "Designed specifically as the primary smart-contract language for one or more VMs.",
  },
  "vm-compatible": {
    label: "VM-Compatible Language",
    description: "General-purpose or systems language compiled directly to a blockchain VM target.",
  },
  "wasm-target": {
    label: "WASM Compilation Target",
    description: "Systems language compiled to WebAssembly for Wasm-based contract runtimes.",
  },
  dsl: {
    label: "Domain-Specific Language",
    description: "High-level or low-level DSL tailored to specific contract semantics or safety guarantees.",
  },
  "zk-circuit": {
    label: "ZK Circuit Language",
    description: "Constraint-system language for arithmetic circuits and zero-knowledge proofs.",
  },
  "protocol-script": {
    label: "Protocol Scripting",
    description: "Stack-based or UTXO predicate language for transaction spending conditions.",
  },
  "testing-sdk": {
    label: "Testing & Off-Chain SDK",
    description: "Used for contract test suites, deployment scripts, and off-chain client integration.",
  },
};

export interface LanguageRecord {
  id: string;
  name: string;
  classification: LanguageClassification;
  paradigm: string;
  summary: string;
  memoryAndStorageModel: string;
  securityConsiderations: string;
  primaryTooling: string[];
  officialDocsUrl: string;
}

export const LANGUAGE_REGISTRY: readonly LanguageRecord[] = [
  {
    id: "solidity",
    name: "Solidity",
    classification: "native-contract",
    paradigm: "Object-oriented, statically typed",
    summary:
      "Primary contract language for the Ethereum Virtual Machine (EVM) and EVM-compatible L1/L2 networks.",
    memoryAndStorageModel:
      "Explicit separation between persistent 256-bit slot storage, transient storage (EIP-1153), ephemeral memory, and immutable calldata.",
    securityConsiderations:
      "Reentrancy via external calls, storage slot collisions in proxies, integer truncation, signature replay, and access-control bypasses.",
    primaryTooling: ["solc", "Foundry (forge/cast/anvil)", "Hardhat"],
    officialDocsUrl: "https://docs.soliditylang.org/",
  },
  {
    id: "vyper",
    name: "Vyper",
    classification: "native-contract",
    paradigm: "Pythonic, contract-oriented, statically typed",
    summary:
      "Security-focused EVM language emphasizing auditability, bounded loops, and minimal compiler complexity.",
    memoryAndStorageModel:
      "Static memory allocation with explicit storage layout and built-in non-reentrancy decorators.",
    securityConsiderations:
      "Compiler version bounds, @nonreentrant key scoping, and raw_call return data validation.",
    primaryTooling: ["vyper", "Titanoboa", "Foundry / Ape"],
    officialDocsUrl: "https://docs.vyperlang.org/",
  },
  {
    id: "yul",
    name: "Yul",
    classification: "dsl",
    paradigm: "Low-level intermediate representation",
    summary:
      "Structured assembly-like intermediate language for EVM and Ewasm used for inline optimization and custom dispatchers.",
    memoryAndStorageModel:
      "Direct 32-byte word manipulation over EVM stack, linear memory, and sstore/sload storage slots.",
    securityConsiderations:
      "Manual free-memory pointer management, dirty upper bits on sub-256-bit types, and unchecked arithmetic.",
    primaryTooling: ["solc --strict-assembly", "Foundry"],
    officialDocsUrl: "https://docs.soliditylang.org/en/latest/yul.html",
  },
  {
    id: "huff",
    name: "Huff",
    classification: "dsl",
    paradigm: "Stack-oriented EVM macro assembly",
    summary:
      "Low-level EVM assembly language with compile-time macros for maximum bytecode and gas efficiency.",
    memoryAndStorageModel:
      "Manual EVM stack depth tracking, raw opcodes, and explicit memory/storage offsets.",
    securityConsiderations:
      "Stack underflow/overflow, jump table integrity, and missing ABI safety checks.",
    primaryTooling: ["huffc", "Foundry"],
    officialDocsUrl: "https://docs.huff.sh/",
  },
  {
    id: "rust",
    name: "Rust",
    classification: "wasm-target",
    paradigm: "Systems, ownership-based, memory-safe",
    summary:
      "Dominant systems language for Solana programs, CosmWasm, Polkadot ink!, Stellar Soroban, NEAR, Casper, and Arbitrum Stylus.",
    memoryAndStorageModel:
      "Compile-time ownership and borrowing without garbage collection; on-chain state is passed via explicit account buffers or host-function storage.",
    securityConsiderations:
      "Integer overflow in release builds if unchecked, account ownership/signer checks (Solana), and deserialization panic vectors.",
    primaryTooling: ["cargo", "Anchor", "cargo-cosmwasm", "stellar-cli", "cargo-stylus"],
    officialDocsUrl: "https://www.rust-lang.org/",
  },
  {
    id: "move",
    name: "Move",
    classification: "native-contract",
    paradigm: "Resource-oriented, linear types",
    summary:
      "Capability- and resource-safe smart contract language powering Aptos, Sui, and Movement ecosystems.",
    memoryAndStorageModel:
      "Linear resource types with explicit abilities (key, store, copy, drop) stored in global accounts (Aptos) or object graphs (Sui).",
    securityConsiderations:
      "Missing capability checks, shared-object race assumptions (Sui), and generic type-parameter spoofing.",
    primaryTooling: ["aptos-cli", "sui-cli", "Move Prover"],
    officialDocsUrl: "https://move-language.github.io/move/",
  },
  {
    id: "cairo",
    name: "Cairo",
    classification: "native-contract",
    paradigm: "Provable, Rust-inspired, Sierra-compiled",
    summary:
      "Provable programming language for Starknet smart contracts and STARK validity proofs.",
    memoryAndStorageModel:
      "Write-once immutable Cairo memory segments compiled to safe Sierra intermediate representation and Starknet storage maps.",
    securityConsiderations:
      "Felt252 field-arithmetic wraparound, L1-to-L2 message handler authorization, and account-abstraction validate/execute separation.",
    primaryTooling: ["scarb", "snforge", "starkli"],
    officialDocsUrl: "https://book.cairo-lang.org/",
  },
  {
    id: "aiken",
    name: "Aiken",
    classification: "native-contract",
    paradigm: "Functional, statically typed, eUTXO",
    summary:
      "Modern functional smart contract language and toolchain for Cardano Plutus validators.",
    memoryAndStorageModel:
      "Stateless eUTXO spending/minting validators evaluating datum, redeemer, and ScriptContext.",
    securityConsiderations:
      "Double satisfaction across UTXOs, missing datum/value preservation checks, and unvalidated minting policies.",
    primaryTooling: ["aiken", "Lucid / Mesh"],
    officialDocsUrl: "https://aiken-lang.org/",
  },
  {
    id: "plutus-haskell",
    name: "Plutus / Haskell",
    classification: "native-contract",
    paradigm: "Pure functional",
    summary:
      "Haskell-based Plutus Core authoring environment for Cardano on-chain validators and off-chain transaction builders.",
    memoryAndStorageModel:
      "Immutable UTXO datums and redeemers compiled to Untyped Plutus Core (UPLC).",
    securityConsiderations:
      "Script execution budget (CPU/memory) limits, UTXO contention, and continuing-output validation.",
    primaryTooling: ["cabal", "plutus-tx", "cardano-cli"],
    officialDocsUrl: "https://plutus.cardano.intersectmbo.org/",
  },
  {
    id: "typescript",
    name: "TypeScript",
    classification: "testing-sdk",
    paradigm: "Multi-paradigm, statically typed",
    summary:
      "Used across NEAR contract SDKs (near-sdk-js), Hardhat/Viem/Ethers testing, and off-chain dApp & indexer tooling.",
    memoryAndStorageModel:
      "Managed heap in JS/WASM runtimes; serialized key-value state in NEAR contract environments.",
    securityConsiderations:
      "Floating-point precision loss for token amounts (always use BigInt), prototype pollution, and signer/predecessor confusion.",
    primaryTooling: ["near-sdk-js", "viem", "ethers", "vitest"],
    officialDocsUrl: "https://www.typescriptlang.org/",
  },
  {
    id: "motoko",
    name: "Motoko",
    classification: "native-contract",
    paradigm: "Actor-based, statically typed",
    summary:
      "Actor-model language designed for Internet Computer canisters with orthogonal persistence.",
    memoryAndStorageModel:
      "Orthogonal persistent actor memory with stable variables across canister upgrades.",
    securityConsiderations:
      "Inter-canister async call reentrancy (state changes before await), cycle exhaustion, and upgrade hooks.",
    primaryTooling: ["dfx", "moc", "mops"],
    officialDocsUrl: "https://internetcomputer.org/docs/current/motoko/main/motoko",
  },
  {
    id: "clarity",
    name: "Clarity",
    classification: "native-contract",
    paradigm: "Decidable, Lisp-like, interpreted",
    summary:
      "Decidable smart contract language for Stacks (Bitcoin L2) executed directly without compilation.",
    memoryAndStorageModel:
      "Typed data maps and variables with native Bitcoin state inspection and post-conditions.",
    securityConsiderations:
      "Trait parameter validation, post-condition enforcement, and tx-sender vs contract-caller checks.",
    primaryTooling: ["clarinet", "stacks.js"],
    officialDocsUrl: "https://docs.stacks.co/clarity",
  },
  {
    id: "func",
    name: "FunC",
    classification: "native-contract",
    paradigm: "C-like, stack/cell-based",
    summary:
      "Domain-specific language for TON Virtual Machine (TVM) smart contracts manipulating persistent cells.",
    memoryAndStorageModel:
      "Tree of 1023-bit cells (TVM) with explicit slice/builder serialization.",
    securityConsiderations:
      "Asynchronous bounce message handling, gas forwarding exhaustion, and replay protection via seqno.",
    primaryTooling: ["func", "Blueprint", "ton-sandbox"],
    officialDocsUrl: "https://docs.ton.org/develop/func/overview",
  },
  {
    id: "tact",
    name: "Tact",
    classification: "native-contract",
    paradigm: "Actor-based, TypeScript-inspired",
    summary:
      "High-level statically typed language for TON designed for safer message-passing contracts.",
    memoryAndStorageModel:
      "Typed contract state compiled to FunC and TVM cells with automatic serialization.",
    securityConsiderations:
      "Message-value accounting, bounced message state rollback, and actor message ordering.",
    primaryTooling: ["tact", "Blueprint"],
    officialDocsUrl: "https://docs.tact-lang.org/",
  },
  {
    id: "teal",
    name: "TEAL / Algorand Python",
    classification: "dsl",
    paradigm: "Stack-based assembly / Python DSL",
    summary:
      "Transaction Execution Approval Language and Puya Python compiler for the Algorand Virtual Machine (AVM).",
    memoryAndStorageModel:
      "Global, local, and box storage with atomic transaction groups.",
    securityConsiderations:
      "RekeyTo/CloseRemainderTo field checks in stateless/stateful scripts and group-size validation.",
    primaryTooling: ["algokit", "puyapy", "goal"],
    officialDocsUrl: "https://developer.algorand.org/docs/get-details/dapps/avm/teal/",
  },
  {
    id: "michelson",
    name: "Michelson / LIGO / SmartPy",
    classification: "native-contract",
    paradigm: "Stack-based / ML-like / Pythonic",
    summary:
      "Tezos Michelson stack VM and its high-level frontends (LIGO, SmartPy) designed for formal verification.",
    memoryAndStorageModel:
      "Typed single storage value per contract returned alongside emitted operations.",
    securityConsiderations:
      "Operation ordering (breadth-first execution in Tezos), callback authorization, and mutez overflow.",
    primaryTooling: ["ligo", "smartpy", "octez-client"],
    officialDocsUrl: "https://tezos.gitlab.io/active/michelson.html",
  },
  {
    id: "noir",
    name: "Noir",
    classification: "zk-circuit",
    paradigm: "Rust-like ZK circuit DSL",
    summary:
      "Backend-agnostic zero-knowledge circuit language compiling to ACIR for SNARK/Barretenberg and other provers.",
    memoryAndStorageModel:
      "Private and public circuit witnesses constrained over prime fields.",
    securityConsiderations:
      "Under-constrained witnesses, field overflow wraparound, and missing range checks.",
    primaryTooling: ["nargo", "bb (Barretenberg)"],
    officialDocsUrl: "https://noir-lang.org/docs/",
  },
  {
    id: "circom",
    name: "Circom",
    classification: "zk-circuit",
    paradigm: "R1CS arithmetic circuit DSL",
    summary:
      "Arithmetic circuit compiler generating R1CS constraints and WebAssembly/C++ witness calculators for Groth16/PLONK.",
    memoryAndStorageModel:
      "Signals and quadratic constraints over BN254/BLS12-381 scalar fields.",
    securityConsiderations:
      "Using `<--` assignment without `===` constraint (under-constrained signals) and non-deterministic witnesses.",
    primaryTooling: ["circom", "snarkjs"],
    officialDocsUrl: "https://docs.circom.io/",
  },
  {
    id: "leo",
    name: "Leo",
    classification: "zk-circuit",
    paradigm: "Statically typed ZK application language",
    summary:
      "Zero-knowledge smart contract language for the Aleo network compiling to Aleo instructions.",
    memoryAndStorageModel:
      "Private encrypted records (UTXO-like) and public on-chain mappings.",
    securityConsiderations:
      "Async finalize block state races and record consumption privacy leaks.",
    primaryTooling: ["leo", "snarkVM"],
    officialDocsUrl: "https://developer.aleo.org/leo/",
  },
  {
    id: "sway",
    name: "Sway",
    classification: "native-contract",
    paradigm: "Rust-inspired, FuelVM",
    summary:
      "Domain-specific smart contract, script, and predicate language for the FuelVM UTXO execution environment.",
    memoryAndStorageModel:
      "UTXO native assets with FuelVM registers and contract storage slots.",
    securityConsiderations:
      "Native asset ID forwarding checks (`msg_asset_id`) and predicate statelessness.",
    primaryTooling: ["forc", "fuels-rs", "fuels-ts"],
    officialDocsUrl: "https://docs.fuel.network/docs/sway/",
  },
  {
    id: "bitcoin-script",
    name: "Bitcoin Script",
    classification: "protocol-script",
    paradigm: "Forth-like, non-Turing-complete stack language",
    summary:
      "Stack-based predicate language securing Bitcoin UTXO spending conditions, timelocks, and Taproot scripts.",
    memoryAndStorageModel:
      "Stateless execution stack + altstack operating per transaction input witness.",
    securityConsiderations:
      "Signature hash flags, malleability in legacy scripts, and Tapscript leaf-version rules.",
    primaryTooling: ["bitcoind", "rust-miniscript", "btcdeb"],
    officialDocsUrl: "https://en.bitcoin.it/wiki/Script",
  },
];

export function getLanguageById(id: string): LanguageRecord | undefined {
  return LANGUAGE_REGISTRY.find((l) => l.id === id);
}
