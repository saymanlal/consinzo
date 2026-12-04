# Solution Walkthrough: Library Management

The reference implementation in `src/LibraryRegistry.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `b.borrower == address(0)` on borrow and `b.borrower == msg.sender` on returnBook.
