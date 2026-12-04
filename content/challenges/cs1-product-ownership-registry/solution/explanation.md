# Solution Walkthrough: Product Ownership Registry

The reference implementation in `src/ProductRegistry.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `msg.sender == items[serial].currentOwner` in `transferItem`.
