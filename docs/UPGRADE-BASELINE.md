# CONSINZO Platform Upgrade Baseline (M0)

Date: 2026-12-01  
Base commit: `a3a1bc2d8a7b45589c43be320bceecd33c7cd40e` (`main`)

## 1. Repository Architecture

- **Monorepo**: `pnpm` workspace (`apps/*`, `packages/*`, `runners/*`) with 14 workspace projects.
- **Web App (`apps/web`)**: Next.js 15 (`next` ^15.1.3 / 15.5.29), React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/postcss`), TanStack React Query, `viem`, `zod`, `@supabase/ssr` + `@supabase/supabase-js`.
- **Packages (`packages/*`)**:
  - `@consinzo/challenge-spec`: Zod manifest schema and `PublicChallengeView` contract.
  - `@consinzo/ecosystem-registry`: Ecosystem definitions, support levels, and toolchains.
  - `@consinzo/editor`: Monaco editor wrapper.
  - `@consinzo/execution-sdk`: Runner interface definitions.
  - `@consinzo/scoring`: Deterministic scoring without hidden test leakage.
  - `@consinzo/shared`: Constants, design tokens, error types.
  - `@consinzo/ui`: Shared UI primitives.
  - `@consinzo/validators`: Snapshot path-traversal and challenge package validators.
- **Runners (`runners/*`)**:
  - `@consinzo/runner-common`
  - `@consinzo/runner-evm` (`solc` 0.8.28 + EVM execution)
  - `@consinzo/runner-near` (TypeScript + isolated VM context)
  - `@consinzo/runner-contract-sim` (added recently, not yet in `pnpm-lock.yaml`)
- **Database (`supabase/`)**: Migrations `0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_difficulty_tiers_contact_identity.sql`, and `seed.sql`. Local file-backed fallback store in `apps/web/src/lib/store.ts` when Supabase env vars are absent.
- **Content (`content/challenges/`)**: 188 challenge packages.

## 2. Baseline Verification Results & Existing Defects

| Check | Status | Details |
|---|---|---|
| `pnpm install --frozen-lockfile` | **FAIL** | `pnpm-lock.yaml` is out of sync with `apps/web/package.json` (`@consinzo/runner-contract-sim@workspace:*` missing from lockfile). |
| `pnpm -r typecheck` | **PASS** | All 13 workspace packages with `typecheck` passed. |
| `pnpm test` (packages + runners) | **PASS** | `validators` (2/2), `scoring` (2/2), `runner-evm` (2/2), `runner-near` (2/2). |
| `pnpm --filter @consinzo/web test` | **FAIL** | 34/36 passed, 2 failed: `src/lib/api-routes.test.ts:105` (`getEcosystemRunner("solana")` now returns `ContractSimRunner` instead of throwing 422) and `src/lib/challenges-routing.test.ts:79` (`evmCount + nearCount` is 181 vs 188 total published challenges). |
| `pnpm lint` | **FAIL** | ESLint 9.39.5 has no flat config (`eslint.config.mjs` / `eslint.config.js`). |
| `pnpm --filter @consinzo/web build` | **FAIL** | Fails on Node `v20.19.2` with `ERR_REQUIRE_ESM` (`@tailwindcss/node@4.3.5` requiring `magic-string@1.4.5/dist/index.mjs`). |
| `pnpm validate:challenges` | **PASS** | `188/188` challenges validated. |
| `.github/workflows/ci.yml` | **DEFECT** | Uses `pnpm install --frozen-lockfile || pnpm install` (masks lockfile drift) and omits `pnpm lint`. |

## 3. Milestone Implementation Checklist

- [x] **M0** — Repository audit and baseline (`chore: establish CONSINZO upgrade baseline`)
- [ ] **M1** — Build and deployment stability (`fix(ci): stabilize build and deployment workflows`)
- [ ] **M2** — Design system and themes (`feat(ui): introduce platform-wide theme system`)
- [ ] **M3** — SolveDeck transformation (`feat(solvedeck): introduce unified engineering workspace`)
- [ ] **M4** — Curriculum and challenge engine (`feat(curriculum): add progressive multi-language challenge architecture`)
- [ ] **M5 / M5A–M5E** — Ecosystem, language, capability matrix, discovery, variants, and adapters
- [ ] **M6** — Security Arena upgrade
- [ ] **M7** — Protocol Lab and Knowledge Hub
- [ ] **M8 / M8A–M8C** — Academy (language, ecosystem, and cross-language tracks)
- [ ] **M9** — Competition management & Organizer Dashboard
- [ ] **M10** — User & Organizer Dashboard analytics
- [ ] **M11 / M11A–M11B** — Content expansion (validated batches)
- [ ] **M12–M23** — On-chain engineering, Cross-chain, Real-world problems, Bug bounty center, DeFi, ZK, Unified workspace & Final release verification
