# Solution Walkthrough: Even or Odd

The reference implementation in `src/ParityChecker.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. `isEven(n)` returns `n % 2 == 0`.
2. `parityLabel(n)` returns `n % 2 == 0 ? "even" : "odd"`.
