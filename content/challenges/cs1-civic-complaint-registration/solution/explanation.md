# Solution Walkthrough: Civic Complaint Registration

The reference implementation in `src/ComplaintRegistry.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Require `msg.sender == moderator` on `markInReview` (from `Open`) and `resolveComplaint` (from `InReview`).
