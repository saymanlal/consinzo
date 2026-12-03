# CONSINZO — Product & Technical Architecture

```
CONSINZO CORE (apps/web + packages/*)
├── Identity & Auth (Supabase Auth + SIWE EIP-4361 + Role-Based Access Control)
├── Data Layer (Dual-mode: Supabase PostgreSQL + RLS | Local JSON Store for dev/test)
├── Ecosystem & Language Registry (@consinzo/ecosystem-registry)
├── Challenge Engine (@consinzo/challenge-spec, @consinzo/validators, @consinzo/scoring)
├── Execution Orchestration (@consinzo/execution-sdk + runner-dispatch)
│   ├── @consinzo/runner-evm (solc 0.8.28 + EthereumJS EVM)
│   ├── @consinzo/runner-near (TypeScript 5.9 + Node VM shim)
│   └── @consinzo/runner-contract-sim (Solana, Aptos, Sui, Stellar, Starknet, Cosmos)
└── Commercial & Operating Layer (Organizations, Plans, Inquiries, Funding, Prospects, Partnerships)
```

All verticals share authentication, profiles, submissions, scoring, and analytics without duplicating apps.
