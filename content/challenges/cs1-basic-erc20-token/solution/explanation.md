# Solution Walkthrough: Basic ERC-20 Token

The reference implementation in `src/StarterERC20.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. In `transferFrom`, require `allowance[from][msg.sender] >= amount` and subtract it before updating balances.
