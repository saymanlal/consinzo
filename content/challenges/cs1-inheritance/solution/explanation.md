# Solution Walkthrough: Inheritance

The reference implementation in `src/TieredDiscount.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Override `discountPct()` in `ProDiscount is BaseDiscount` to return `20` instead of `5`.
