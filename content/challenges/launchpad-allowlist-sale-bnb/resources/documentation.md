# Allowlist Launchpad Sale (BNB Chain / Solidity)

Concepts used in this challenge:

- `payable` functions and `msg.value` to accept native BNB.
- `block.timestamp` for a sale window. A half-open window (`start <= now < end`) avoids an overlap between "buying" and "withdrawing".
- Owner-only admin functions with a modifier, and batch updates over a `calldata` array.
- Cumulative caps: compare the running total plus the new amount, never the new amount alone.
- Sending native coin with `call{value: ...}("")` and checking the returned `bool`.
- `immutable` variables for settings fixed at deployment.

Launchpads on BNB Chain usually split a sale into two contracts: the sale (this challenge), which records `purchased` amounts, and a claim or vesting contract that later hands out the tokens.

Further reading:

- Global variables (`msg.value`, `block.timestamp`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
- Sending and receiving Ether/BNB: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
- Deploying on BNB Smart Chain: https://docs.bnbchain.org/bnb-smart-chain/developers/deploy/remix/
