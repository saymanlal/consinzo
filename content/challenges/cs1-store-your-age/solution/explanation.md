# Solution Walkthrough: Store Your Age

The reference implementation in `src/AgeTracker.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Store `uint256 private age;` and enforce `newAge > 0 && newAge <= 150`.
