# Solution Walkthrough: Basic Bank Account

The reference implementation in `src/SimpleBank.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Update `balances[msg.sender] -= amount;` BEFORE calling `msg.sender.call{value: amount}("")`.
