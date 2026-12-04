# Solution Walkthrough: Subtraction

The reference implementation in `src/Subtractor.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. In `safeSub(a, b)`, `require(a >= b, "Underflow"); return a - b;`.
2. In `absDiff(a, b)`, compare `a >= b ? a - b : b - a`.
