# CONSINZO — Execution Architecture

## Current Modes
- **Mode A (In-Process Serverless):** Active on Vercel for EVM (`solc` 0.8.28 + EthereumJS EVM) and NEAR (TypeScript VM shim) and `ContractSim`. Bounded by `CONSINZO_EXECUTION_TIMEOUT_MS=8000` on Vercel Hobby.
- **Mode B (Local CLI Validation):** `pnpm validate:challenges` runs all 195+ challenge packages locally against both starter (must compile and fail) and reference solution (must pass all public and hidden tests).
- **Mode C (Isolated Remote Worker — Planned):** Containerized worker pool for native `forge`, `cargo build-sbf`, `aptos move test`, `sui move test`, `scarb`, and `aiken` toolchains. Disabled until dedicated worker infrastructure is provisioned.

## Security Guarantees
- Hidden tests and reference solutions live in `content/challenges/<slug>/evaluation/hidden` and `solution/reference` — never returned by `GET /api/v1/challenges/[slug]` or `/api/v1/execution/compile`.
- Path traversal and protected-path overwrites are rejected by `@consinzo/validators`.
