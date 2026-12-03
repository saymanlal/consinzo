# CONSINZO — Execution Adapter Specification

Interface defined in `@consinzo/execution-sdk` and dispatched via `apps/web/src/lib/runner-dispatch.ts`.

## Required Adapter Contract
Every ecosystem adapter must declare:
1. Supported ecosystem IDs and primary languages.
2. Pinned toolchain versions (`solc`, `near-sdk-js`, etc.).
3. Supported operations (`compile`, `runPublicTests`, `runHiddenEvaluation`).
4. Resource limits (timeout via `CONSINZO_EXECUTION_TIMEOUT_MS`, gas/step caps).
5. Deterministic error mapping (compiler diagnostics with file/line/column).
6. Strict isolation: never trust client-submitted test files (`test/*` are always overwritten with authoritative server-side suites).
