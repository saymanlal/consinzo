# Transfer Tax Token (BNB Chain / Solidity)

Concepts used in this challenge:

- The BEP-20 interface (`totalSupply`, `balanceOf`, `transfer`, `approve`, `allowance`, `transferFrom`, and the `Transfer` / `Approval` events). It matches ERC-20 on Ethereum.
- Fee-on-transfer: one `_transfer` debits the sender by the full amount and credits the recipient and the treasury, emitting a `Transfer` event for each credit so explorers show where every token went.
- Basis-point math: `amount * bps / 10_000`. Multiply before dividing to avoid losing precision. The result rounds down.
- Owner-only setters guarded by a modifier, and a hard cap (`MAX_TAX_BPS`) so even the owner cannot set a punishing tax.
- Exemption lists for addresses such as the owner, the treasury, or a liquidity pair.

Integration note: DEX routers and other contracts must expect that the recipient receives less than `amount` from a fee-on-transfer token. Always measure the balance change instead of trusting the requested amount.

Further reading:

- BEP-20 specification: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity function modifiers: https://docs.soliditylang.org/en/v0.8.28/contracts/function-modifiers.html
- Solidity events: https://docs.soliditylang.org/en/v0.8.28/contracts/events.html
