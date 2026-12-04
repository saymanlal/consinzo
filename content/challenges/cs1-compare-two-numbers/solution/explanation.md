# Solution Walkthrough: Compare Two Numbers

The reference implementation in `src/NumberComparator.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. If `a > b` return `1`; if `a < b` return `-1`; else return `0`.
