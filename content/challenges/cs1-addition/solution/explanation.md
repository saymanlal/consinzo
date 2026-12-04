# Solution Walkthrough: Addition

The reference implementation in `src/Adder.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. `add(a, b)` returns `a + b`.
2. `addToTotal(amount)` does `runningTotal += amount;`.
