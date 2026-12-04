# Solution Walkthrough: Donation Manager

The reference implementation in `src/DonationManager.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Zero `c.balance` BEFORE sending `amount` to `c.beneficiary`.
