# CONSINZO — Capability Matrix

Source of truth: `CAPABILITY_MATRIX` in `packages/ecosystem-registry/src/capabilities.ts` (27 entries).

## Verified Execution Statuses
- **`production-verified` (`in-process`):**
  - `ethereum-evm` / Solidity (`solc` 0.8.28 + EthereumJS VM)
  - `bnb` / Solidity (`solc` 0.8.28 + EthereumJS VM)
  - `base` / Solidity (`solc` 0.8.28 + EthereumJS VM)
  - `arbitrum` / Solidity (`solc` 0.8.28 + EthereumJS VM)
  - `near` / TypeScript (`near-sdk-js` shim + Node VM)
- **`testing-verified` (`in-process`):**
  - `tron` / Solidity (EVM subset)
  - `solana` / Rust (`ContractSim`)
  - `aptos` / Move (`ContractSim`)
  - `sui` / Move (`ContractSim`)
  - `stellar` / Rust Soroban (`ContractSim`)
  - `starknet` / Cairo (`ContractSim`)
  - `cosmos` / Rust CosmWasm (`ContractSim`)
- **`compilation-verified`:** `ethereum-evm` / Yul (`solc --strict-assembly`)
- **`learning-only` (`spec-only`):** Vyper, Arbitrum Stylus Rust, NEAR Rust, Cardano (Aiken/Plutus), Algorand TEAL, Tezos Michelson/LIGO, TON (Tact/FunC), ICP Motoko, Stacks Clarity, Aleo Leo, Fuel Sway, Bitcoin Script.
