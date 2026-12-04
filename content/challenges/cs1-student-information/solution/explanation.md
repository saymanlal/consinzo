# Solution Walkthrough: Student Information

The reference implementation in `src/StudentProfileBox.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Keep `name`, `rollNumber`, and `isEnrolled` in storage and return all three in `getStudent()`.
