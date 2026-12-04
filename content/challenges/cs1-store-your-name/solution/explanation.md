# Solution Walkthrough: Store Your Name

The reference implementation in `src/NameRegistry.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Keep `string private name;` and initialize it in `constructor(string memory initialName)`.
2. Require non-empty string (`bytes(newName).length > 0`) in `setName`.
