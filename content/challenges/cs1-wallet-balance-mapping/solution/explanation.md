# Solution Walkthrough: Wallet Balance Mapping

The reference implementation in `src/WalletLedger.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `recipient != address(0)` and `balances[msg.sender] >= amount` before updating both balances.
