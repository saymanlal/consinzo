# Solution Walkthrough: Favorite Number

The reference implementation in `src/FavoriteNumber.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Declare `mapping(address => uint256) private favorites;` and write to `favorites[msg.sender] = num;`.
