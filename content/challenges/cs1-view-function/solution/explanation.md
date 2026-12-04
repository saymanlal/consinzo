# Solution Walkthrough: View Function

The reference implementation in `src/VaultFeeReader.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Compute `(amount * feeBps) / 10_000` in `quoteFee`.
