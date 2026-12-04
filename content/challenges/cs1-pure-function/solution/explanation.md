# Solution Walkthrough: Pure Function

The reference implementation in `src/PureMathKit.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Sum `1..n` in `sumUpTo(uint256 n)` and cap `n <= 1000`.
