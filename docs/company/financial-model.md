# CONSINZO — Financial Model (Framework & Assumptions)

*Disclaimer: This document defines the unit-economics framework and cost structure. It does NOT report historical revenue or fabricated projections.*

## Current Infrastructure Cost Baseline (Verified)
- **Hosting (Vercel):** Hobby / Free tier (`$0/mo` baseline).
- **Database & Auth (Supabase):** Free tier (`$0/mo` baseline).
- **Code Execution:** In-process EVM (`solc` + EthereumJS) and NEAR VM inside Next.js API routes (`$0/mo` incremental runner cost; constrained by serverless timeout `CONSINZO_EXECUTION_TIMEOUT_MS=8000`).
- **CI/CD:** GitHub Actions standard runners.

## Planned Cost Scaling Triggers
- **Remote Isolated Runner (Mode C):** Required when concurrent untrusted Rust/Move/Cairo compilation or high-throughput competitions exceed serverless limits (~$20–$80/mo dedicated worker VPS).
- **Supabase Pro / Vercel Pro:** Triggered when MAU, database size (>500MB), or team seats exceed free-tier quotas.

## Key Unit Economics to Track
- **CAC (Developer):** Target near `$0` via GitHub, open challenges, university chapters, and ecosystem competitions.
- **Compute Cost per 1,000 Executions:** Tracked via execution logs to ensure Pro/Enterprise margins remain >80%.
- **Enterprise ACV vs. Sales Cycle:** Tracked in the Sales CRM (`prospects` / `deals`).
