# BNB Tip Jar (BNB Chain / Solidity)

On BNB Smart Chain the native coin is BNB, handled exactly like ETH on Ethereum: a function must be `payable` to receive it, `msg.value` holds the amount in wei, and `address(this).balance` returns the contract's holdings.

Pattern used here:
1. Validate input (`if (msg.value == 0) revert NoTip();`).
2. Update a per-sender ledger and a running total with `+=`.
3. Expose the real balance through a `view` function.

Without `receive()`/`fallback()`, plain BNB transfers to the contract revert, so the ledger and the balance stay in sync (apart from forced sends such as selfdestruct, which are out of scope).

References:
- Global variables (`msg.value`, `address.balance`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
- Contracts (payable, errors): https://docs.soliditylang.org/en/v0.8.28/contracts.html
