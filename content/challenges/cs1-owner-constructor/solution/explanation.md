# Solution Walkthrough: Owner Constructor

The reference implementation in `src/OwnedGreeting.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Set `owner = msg.sender;` inside `constructor(string memory initialMsg)`.
2. Check `require(msg.sender == owner, "Not owner");` in `updateMessage`.
