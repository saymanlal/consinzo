# CONSINZO — Existing Product & Repository Audit (M0 Baseline)

**Audit Date:** 2026-12-03  
**Repository:** `https://github.com/saymanlal/consinzo` (branch `main`, HEAD `41037d0`)  
**Production URL:** `https://consinzo.vercel.app`  
**Auditor:** Founding Execution Team (M0 Baseline)

---

## 1. Existing Technical Architecture

- **Monorepo:** `pnpm` workspace (`apps/*`, `packages/*`, `runners/*`) with 14 workspace projects (`pnpm-workspace.yaml`).
- **Frontend & API (`apps/web`):**
  - Next.js `15.5.29` (App Router), React `19.0.0`, TypeScript `5.7.2`, Tailwind CSS v4 (`@tailwindcss/postcss`), TanStack React Query `5.62.7`, `viem` `2.58.8`, `zod` `3.24.1`, `lucide-react` `0.468.0`, `@supabase/ssr` & `@supabase/supabase-js`.
  - Requires **Node.js `>=22.0.0`** (`engines` in `package.json`, CI uses Node 22). Note: running `next build` on Node 20.x fails with `ERR_REQUIRE_ESM` in `@tailwindcss/node` / `magic-string`, whereas Node `v22.21.1` builds cleanly (512 static pages).
- **Shared Packages (`packages/*`):**
  - `@consinzo/challenge-spec`: Zod manifest schema and `PublicChallengeView` contract.
  - `@consinzo/ecosystem-registry`: Ecosystem registry (`15` core ecosystems + `14` discovery networks = `29` ecosystems), `LANGUAGE_REGISTRY` (`21` languages), and `CAPABILITY_MATRIX` (`27` entries).
  - `@consinzo/editor`: Monaco editor wrapper.
  - `@consinzo/execution-sdk`: Runner interface definitions.
  - `@consinzo/scoring`: Deterministic scoring without hidden test leakage.
  - `@consinzo/shared`: Constants, design tokens, error types, role names.
  - `@consinzo/ui`: Shared UI primitives.
  - `@consinzo/validators`: Snapshot path-traversal and challenge package validators.
- **Execution Runners (`runners/*`):**
  - `@consinzo/runner-common`: Shared runner utilities.
  - `@consinzo/runner-evm`: `solc` `0.8.28` + in-process EthereumJS EVM execution + Foundry-style cheatcode support.
  - `@consinzo/runner-near`: TypeScript `5.9.3` + `near-sdk-js` shim in isolated Node VM context.
  - `@consinzo/runner-contract-sim`: Deterministic syntax & behavioral contract-logic simulator for Solana, Aptos, Sui, Stellar, Starknet, and Cosmos.
- **Database (`supabase/`):**
  - Migrations `0001_initial_schema.sql` (42 tables), `0002_rls_policies.sql`, `0003_difficulty_tiers_contact_identity.sql`, and `0004_organizer_competition_fields.sql` (uncommitted local migration adding contest lifecycle fields and `contest_announcements`).
  - Dual-mode data adapter (`apps/web/src/lib/data-adapter.ts`) supporting Supabase PostgreSQL + Auth when configured, and a local JSON file-backed fallback store (`apps/web/src/lib/store.ts`) for local/dev/test execution.
- **Deployment & CI/CD:**
  - Vercel (`vercel.json`: `pnpm install`, `pnpm --filter @consinzo/web build`, `apps/web/.next`).
  - GitHub Actions: `.github/workflows/ci.yml` (`lint`, package/runner tests, `typecheck`, `@consinzo/web` tests, `validate:challenges`, `next build`), `challenge-validation.yml`, and `evaluation.yml`.

---

## 2. Production vs. Repository Comparison

Verified against `https://consinzo.vercel.app` on 2026-12-03:

| Surface / Endpoint | Production (`consinzo.vercel.app`) | Local Repository (`main` + working tree) | Gap / Difference |
|---|---|---|---|
| `/`, `/about`, `/contact`, `/docs`, `/legal/*` | `200 OK` | Present | In sync |
| `/challenges`, `/challenges/[slug]`, `/workspace/[slug]` | `200 OK` (`192` challenges via `/api/v1/challenges`) | `195` challenge directories in `content/challenges` | 3 local challenges not yet synced/deployed to production |
| `/ecosystems`, `/languages`, `/academy`, `/knowledge`, `/protocols`, `/security`, `/competitions` | `200 OK` | Present | In sync |
| `/api/v1/health` | `200 OK` (`authMode: "supabase"`, `activeEcosystems: ["ethereum-evm", "near"]`, `bundledSolcVersion: "0.8.28"`) | Present | In sync |
| `/organizer`, `/organizer/login`, `/api/v1/organizer/overview` | `404 Not Found` | Present in uncommitted working tree | Uncommitted M9 organizer work not yet committed/deployed |
| `/enterprise`, `/pricing`, `/talent`, `/studio`, `/institutions`, `/partnerships`, `/research`, `/founder` | `404 Not Found` | Not implemented | Missing company & commercial verticals |

---

## 3. Existing Routes Inventory

### Public & Product Pages
- `/` (Overview / Marketing Home)
- `/about`, `/contact`, `/docs`
- `/legal/privacy`, `/legal/security`, `/legal/terms`
- `/auth`, `/auth/callback`
- `/challenges` (SolveDeck), `/challenges/[slug]`, `/workspace/[slug]`
- `/security` (Security Arena)
- `/protocols` (Protocol Lab)
- `/ecosystems`, `/ecosystems/[id]`
- `/languages`, `/languages/[id]`
- `/knowledge`, `/knowledge/[slug]`
- `/academy`, `/academy/[slug]`
- `/competitions`
- `/organizer`, `/organizer/login` (uncommitted)
- `/dashboard`, `/profile`, `/u/[username]`, `/admin`

### API Routes (`/api/v1/*`)
- Health & Discovery: `/api/v1/health`, `/api/v1/ecosystems`, `/api/v1/challenges`, `/api/v1/challenges/[slug]`, `/api/v1/challenges/[slug]/solution`, `/api/v1/leaderboards`, `/api/v1/profiles`, `/api/v1/profiles/[username]`
- Auth: `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/logout`, `/api/v1/auth/me`, `/api/v1/auth/providers`, `/api/v1/auth/oauth/[provider]`, `/api/v1/auth/otp/start`, `/api/v1/auth/otp/verify`, `/api/v1/auth/wallet/nonce`, `/api/v1/auth/wallet/verify`
- Execution & Submissions: `/api/v1/execution/compile`, `/api/v1/submissions`, `/api/v1/bookmarks`
- Security & Contact: `/api/v1/security/audit-reports`, `/api/v1/contact`
- Competitions & Organizer: `/api/v1/contests`, `/api/v1/contests/[slug]`, `/api/v1/contests/[slug]/register`, `/api/v1/contests/[slug]/teams`, `/api/v1/organizer/overview`
- Admin: `/api/v1/admin/overview`, `/api/v1/admin/challenges`

---

## 4. Feature Inventory & Verification Status

| Feature / Vertical | Status | Notes |
|---|---|---|
| **SolveDeck & Challenge Engine** | **Working and verified** | 195 challenge packages locally; `solc` 0.8.28 + EthereumJS EVM and NEAR TS VM runners verified via tests and `validate:challenges`. |
| **Coding Workspace (Monaco + Multi-file)** | **Working and verified** | `/workspace/[slug]` with server-side public test execution and hidden test isolation on submit. |
| **Authentication (Email + SIWE Wallet)** | **Working and verified** | Email/password + EIP-4361 wallet sign-in + in-browser encrypted wallet vault. OAuth/OTP behind env flags. |
| **Ecosystem Registry & Language Hub** | **Working and verified** | 15 core ecosystems + 14 discovery networks, 21 languages, 27 capability matrix entries. |
| **Security Arena** | **Working and verified** | Exploit-and-patch security challenges + audit report submission API. |
| **Protocol Lab** | **Working and verified** | Interactive simulators (AMM, Vault, Auction, Flash Loan) + protocol labs. |
| **Academy & Knowledge Hub** | **Working and verified** | 6 structured learning tracks (`/academy/[slug]`) and 16+ knowledge entries (`/knowledge/[slug]`). |
| **Competitions & Organizer Dashboard** | **Partially implemented** | Public competitions work; organizer lifecycle (`0004` migration, `/organizer`, `PATCH /api/v1/contests/[slug]`) is in uncommitted working tree; `organizer-auth.test.ts` needed `next/headers` mock. |
| **Admin Dashboard** | **Partially implemented** | Basic overview and challenge listing; lacks commercial, billing, funding, partnership, and CRM controls. |
| **CONSINZO Studio** | **Missing** | No standalone project workspace / GitHub repo linking yet. |
| **CONSINZO Talent** | **Partially implemented** | Public developer portfolios (`/u/[username]`) exist; lacks employer search, verified skill assessments, and hiring workflows. |
| **Enterprise & Institutional Workspaces** | **Missing** | No organization accounts, team workspaces, private assessments, or university cohort management. |
| **Monetization & Billing** | **Missing** | No subscription plans, entitlements, invoices, or payment provider integration. |
| **Funding Intelligence & Partnership CRM** | **Missing** | No funding opportunity database, eligibility tracker, or ecosystem partnership CRM. |
| **Founder Operating Dashboard** | **Missing** | No unified founder view across product, revenue, partnerships, funding, and growth. |

---

## 5. Existing Defects, Technical Debt & Risks

1. **Uncommitted Organizer Work:** Working tree has uncommitted changes in `contests/route.ts`, `competitions/page.tsx`, `data-adapter.ts`, `store.ts`, plus new `/organizer` routes and `0004_organizer_competition_fields.sql`.
2. **Test Suite Failures (Fixed in M0):**
   - `organizer-auth.test.ts` returned `500` instead of `401` because `next/headers` `cookies()` was unmocked in Vitest.
   - `auth-methods.test.ts` first wallet sign-in test could exceed the default `5000ms` timeout under parallel Vitest load.
3. **ESLint Warnings:** 2 non-blocking warnings (`runners/evm/src/evm-runner.ts` `prefer-const`, `apps/web/src/components/protocol-simulators.tsx` unused `setDurationSec`).
4. **In-Process Execution Risk:** User code currently executes in-process (EVM / Node VM) with timeouts; isolated remote container/worker execution (Mode C) is not yet enabled for untrusted multi-tenant workloads at scale.
5. **Challenge Count Target:** 195 challenges exist locally vs. the 300–500+ target.
6. **Missing Commercial & Company Infrastructure:** No Enterprise/Institutional workspaces, pricing/billing, Talent employer workflows, Funding intelligence, Sales CRM, or Company/Product documentation suite under `docs/company/`, `docs/product/`, `docs/roadmap/`.

---

## 6. Features to Preserve, Improve, and Postpone

- **Preserve:** All existing 195 challenges, EVM/NEAR/ContractSim runners, SIWE + Supabase auth, local fallback store, existing routes (`/`, `/challenges`, `/security`, `/protocols`, `/ecosystems`, `/languages`, `/knowledge`, `/academy`, `/competitions`, `/dashboard`, `/profile`, `/u/[username]`, `/organizer`), and brand identity.
- **Improve Now (M1–M6):**
  - Stabilize and commit M9 organizer work + fix test reliability.
  - Create full `docs/company/`, `docs/product/`, and `docs/roadmap/` documentation suite + `docs/company/funding-dossier.md`.
  - Expand public company & commercial surfaces (`/enterprise`, `/institutions`, `/pricing`, `/talent`, `/studio`, `/partnerships`, `/research`) with real backend inquiry/waitlist/assessment persistence.
  - Extend database schema safely (backward-compatible migration `0005_company_commercial_foundation.sql`) for organizations, plans, inquiries, funding opportunities, prospects, and partnerships.
  - Build Founder Operating Dashboard (`/admin/founder` or `/founder`) backed by real database/adapter records.
- **Postpone (until demand/infra):** Full cloud IDE container orchestration for arbitrary native Rust/Move/Cairo toolchains on serverless hosts; paid payment gateway live keys until founder configures legal entity & Stripe/Razorpay keys.
