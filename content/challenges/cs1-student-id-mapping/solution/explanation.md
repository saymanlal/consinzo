# Solution Walkthrough: Student ID Mapping

The reference implementation in `src/StudentIdDirectory.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `require(bytes(students[rollId]).length == 0, "Already registered");`.
