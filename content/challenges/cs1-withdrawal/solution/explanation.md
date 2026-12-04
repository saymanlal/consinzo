# Solution Walkthrough: Withdrawal

The reference implementation in `src/TreasuryWithdraw.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `balances[msg.sender] >= amount`, update state first, then send ETH.
