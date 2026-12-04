# Solution Walkthrough: Interface Implementation

The reference implementation in `src/RewardSystem.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. In `PointsDistributor`, call `calculator.computeBonus(points)` via the stored `IRewardCalculator`.
