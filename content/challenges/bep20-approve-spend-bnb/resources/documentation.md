# BEP-20 Allowances (BNB Chain / Solidity)

Allowances let one address (the *spender*, usually a contract such as a PancakeSwap-style router or a
launchpad sale) move tokens out of another address (the *owner*) up to a limit the owner chose.

The flow every DEX swap uses:

1. The user calls `token.approve(router, amount)`.
2. The user calls the router. The router calls `token.transferFrom(user, pool, amount)`.
3. The token checks and reduces `allowance[user][router]`, then moves the tokens.

Concepts used in this challenge:

- **Nested mapping** `mapping(address => mapping(address => uint256))`: owner, then spender, then amount.
- **`type(uint256).max`**: the largest uint256. By convention an allowance of this value means "unlimited" and is never decreased.
- **`Approval` event**: lets wallets list and revoke approvals.

Further reading:

- Solidity mappings: https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
- Solidity events: https://docs.soliditylang.org/en/v0.8.28/contracts.html#events
- Deploying on BNB Smart Chain with Remix: https://docs.bnbchain.org/bnb-smart-chain/developers/deploy/remix/
