# Solution Walkthrough: Deposit Ether

The reference implementation in `src/EtherVaultDeposit.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `require(msg.value >= minDeposit, "Below min deposit");`.
