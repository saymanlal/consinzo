# Solution Walkthrough: Enum Order Status

The reference implementation in `src/OrderTracker.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Require `status == Status.Pending` to ship or cancel, and `status == Status.Shipped` to deliver.
