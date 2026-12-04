# Solution Walkthrough: Voting Eligibility

The reference implementation in `src/EligibilityGate.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Store `registered[voter]` and `suspended[voter]`, then return `age >= 18 && registered[voter] && !suspended[voter]`.
