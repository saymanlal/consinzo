# Solution Walkthrough: Require Validation

The reference implementation in `src/ScoreValidator.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `require(points >= 1 && points <= 100, "Points 1..100");` before adding.
