# CONSINZO — Risk Register

| ID | Risk | Category | Severity | Mitigation |
|---|---|---|---|---|
| R1 | In-process user code execution DoS or escape on serverless | Security / Infra | High | Enforce strict timeouts (`CONSINZO_EXECUTION_TIMEOUT_MS`), memory/gas caps, rate limits, and migrate untrusted native runners to isolated Mode C containers before scaling |
| R2 | Lockfile / Node version drift breaking CI or Vercel | DevOps | Medium | Enforce Node 22 in CI & Vercel, run `pnpm install --frozen-lockfile`, `typecheck`, `lint`, `test`, and `next build` on every commit |
| R3 | Falsely advertising unsupported ecosystem execution | Product / Trust | Medium | Enforce `CAPABILITY_MATRIX` honest status gating (`production-verified` vs `testing-verified` vs `learning-only`) |
| R4 | Legal entity mismatch blocking grants or enterprise contracts | Legal / Funding | High | Verify entity structure (Pvt Ltd / DPIIT) in `legal-readiness.md` before submitting entity-gated applications |
| R5 | Over-reliance on grants or single ecosystem foundation | Business | Medium | Build multi-channel revenue (Enterprise assessments, Institutional cohorts, Pro SaaS) alongside non-dilutive grants |
| R6 | Fallback JSON store data loss on ephemeral serverless hosts | Backend | High | Enforced strict Supabase persistence in production (`88459a3`: `company-adapter.ts` throws explicit `DATABASE_ERROR` instead of falling back to `readDb()`/`writeDb()`); JSON store restricted to local/dev/test |
| R7 | Migration history drift between SQL Editor & Supabase CLI | DevOps / DB | Medium | Reconcile `0004` and `0005` in `supabase_migrations.schema_migrations` (`supabase migration repair`) and apply `0006_global_rate_limits.sql` |
| R8 | Unverified `0006` RPC in production causing in-memory rate-limit fallback | Security | Medium | `checkRateLimitGlobal` gracefully falls back to in-memory buckets with structured warnings until `0006_global_rate_limits.sql` is applied in production Supabase |
