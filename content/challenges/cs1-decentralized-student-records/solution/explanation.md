# Solution Walkthrough: Decentralized Student Records

The reference implementation in `src/StudentRegistrationSystem.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `rollNo > 0 && studentAddr != address(0) && !byRoll[rollNo].exists` cleanly.
