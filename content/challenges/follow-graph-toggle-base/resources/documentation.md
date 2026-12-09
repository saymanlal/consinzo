# Follow Graph (Base / Solidity)

Demonstrates nested mappings (`mapping(address => mapping(address => bool))`), counters kept consistent with a set, and idempotent state changes.

- Public nested mappings get a getter with two arguments: `isFollowing(follower, account)`.
- Reference: https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
