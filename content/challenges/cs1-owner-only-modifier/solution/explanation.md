# Solution Walkthrough: Owner-Only Modifier

The reference implementation in `src/ModifierGuard.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Use `if (msg.sender != owner) revert NotOwner();` inside `modifier onlyOwner()`.
