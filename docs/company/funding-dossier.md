# CONSINZO — Funding Dossier

## 1. Executive Summary
**CONSINZO** is a universal blockchain engineering, development, security, and infrastructure platform founded by **Sayman Lal**. It unifies multi-ecosystem smart contract learning, browser-based compilation/testing, exploit-and-patch security labs, protocol simulations, competitions, and enterprise developer assessments in one platform.

## 2. Problem Statement
- Blockchain engineering is fragmented across incompatible VMs (EVM, SVM, Move, Cairo, NEAR, CosmWasm, eUTXO, TON).
- Existing learning tools are static or single-chain; Web2 assessment tools cannot evaluate smart contract invariants or security exploits.
- Protocol teams, audit firms, and universities lack a unified environment to train, assess, and verify blockchain engineers.

## 3. Product & Technical Differentiation (Implemented)
- **Live Production Platform:** `https://consinzo.vercel.app`
- **195 Validated Challenges** across Solidity/EVM, NEAR TypeScript, and multi-chain contract simulation (`solc` 0.8.28, EthereumJS EVM, NEAR TS VM, ContractSim).
- **Server-Isolated Hidden Evaluation:** Public tests run in the workspace; hidden tests and reference solutions never leak to the client.
- **29-Ecosystem & 21-Language Registry:** Honest capability matrix distinguishing production-verified execution from learning/spec coverage.
- **Security Arena & Protocol Lab:** Interactive simulators and exploit-and-patch security missions.

## 4. Business Model
- Free **Community** tier for developer acquisition.
- **Professional**, **Teams**, **Enterprise** (private assessments, org workspaces, API), and **Institutional** (university cohorts) plans.
- **Ecosystem Programs** (sponsored onboarding & competitions).

## 5. Traction & Validation Status
- *Current State:* Production deployment live on Vercel + Supabase; 195 challenges validated in CI.
- *90-Day Validation Targets (Not Yet Achieved):* 100 active developers, 50 completed projects, 30 developer interviews, 20 company interviews, 3 institutional pilots, 2 paying business customers, 5 qualified funding applications.

## 6. Risk Analysis & Mitigation
- **Entity / Eligibility Risk:** Verify legal incorporation (e.g., Private Limited / DPIIT) before applying to entity-gated public grants or equity rounds.
- **Compute Isolation Risk:** Move untrusted native Rust/Move/Cairo compilation to isolated worker containers (Mode C) before opening public multi-tenant native compilation.
