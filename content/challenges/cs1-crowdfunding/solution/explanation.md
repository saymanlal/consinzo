# Solution Walkthrough: Crowdfunding

The reference implementation in `src/StarterCrowdfund.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. In `refund()`, require `block.timestamp >= deadline && totalRaised < goal` and zero out `pledges[msg.sender]` BEFORE sending ETH.
