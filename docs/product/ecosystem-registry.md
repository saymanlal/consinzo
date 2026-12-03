# CONSINZO — Ecosystem Registry Specification

Source of truth: `packages/ecosystem-registry/src/index.ts` and `packages/ecosystem-registry/src/capabilities.ts`.

## Current Coverage (Verified)
- **15 Core Ecosystems (`ECOSYSTEM_REGISTRY`):** `ethereum-evm`, `bnb`, `base`, `arbitrum`, `tron`, `solana`, `stellar`, `sui`, `aptos`, `starknet`, `cardano`, `near`, `cosmos`, `algorand`, `tezos`.
- **14 Discovery Networks (`DISCOVERY_ECOSYSTEM_REGISTRY`):** `polygon-pos`, `optimism`, `avalanche`, `monad`, `polkadot`, `ton`, `internet-computer`, `stacks`, `zcash`, `aleo`, `fuel`, `bitcoin`, `casper`, `robinhood-chain`.
- **21 Programming Languages (`LANGUAGE_REGISTRY`):** Solidity, Vyper, Yul, Huff, Rust, Move, Cairo, Aiken, Plutus/Haskell, TypeScript, Motoko, Clarity, FunC, Tact, TEAL/Algorand Python, Michelson/LIGO/SmartPy, Noir, Circom, Leo, Sway, Bitcoin Script.

## Support Levels (0–5)
- `0`: Reference Only
- `1`: Editor Support
- `2`: Compilation Support
- `3`: Execution Support
- `4`: Automated Evaluation (Hidden Tests)
- `5`: Competition-Ready

Every ecosystem must accurately declare its `supportLevel` and `capabilities` without overclaiming.
