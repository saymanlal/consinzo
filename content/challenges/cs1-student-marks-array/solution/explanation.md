# Solution Walkthrough: Student Marks Array

The reference implementation in `src/MarksCard.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Set `marks[subjectIndex] = score;` after checking `subjectIndex < 5 && score <= 100`.
