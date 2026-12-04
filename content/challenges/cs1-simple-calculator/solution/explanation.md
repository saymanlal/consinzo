# Solution Walkthrough: Simple Calculator

The reference implementation in `src/BasicCalculator.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `require(b > 0, "Divide by zero");` in `divide`.
