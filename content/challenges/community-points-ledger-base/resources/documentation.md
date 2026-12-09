# Points Balance Ledger (Base / Solidity)

Covers the core of every fungible token: a `mapping(address => uint256)` of balances, an issuer-only mint (`award`), a `transfer` that checks the sender's balance, and a running `totalPoints` that must equal the sum of all balances.

- A `public` mapping gets a free getter: `balanceOf(address)`.
- Solidity 0.8 reverts on underflow, but an explicit `InsufficientPoints()` error is clearer for users and front ends.
- This is the same accounting an ERC-20 token uses; consumer apps on Base often start with a points ledger before moving to a full token.

References:
- https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
- https://docs.base.org/
