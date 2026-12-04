# Solution Walkthrough: Array Retrieval

The reference implementation in `src/ArraySearch.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `require(values.length > 0, "Empty");` inside `maxValue()`.
