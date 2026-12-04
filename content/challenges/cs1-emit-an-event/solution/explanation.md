# Solution Walkthrough: Emit an Event

The reference implementation in `src/EventBoard.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Keep `mapping(address => string) public latestNote;` and `uint256 public totalPosts;`, emit `NotePosted(msg.sender, totalPosts, note)`.
