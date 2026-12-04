# Solution Walkthrough: Receive Ether

The reference implementation in `src/EtherCatcher.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Increment `receiveCalls` & `totalReceived += msg.value;` inside `receive()` and `fallbackCalls` in `fallback()`.
