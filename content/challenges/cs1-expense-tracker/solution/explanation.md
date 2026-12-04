# Solution Walkthrough: Expense Tracker

The reference implementation in `src/ExpenseTracker.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Store `mapping(address => Expense[]) private userExpenses;` and `mapping(address => mapping(string => uint256)) public categorySpent;`.
