# Anti-Whale Launch Limits (BNB Chain / Solidity)

BEP-20 is BNB Smart Chain's token standard. It is the same interface as Ethereum's ERC-20. Launch
limits are not part of the standard. They are extra rules a token adds inside its own transfer
logic.

Concepts used in this challenge:

- **Max transaction**: a cap on the amount moved by one transfer. It limits how much a single buy or sell can move the price.
- **Max wallet**: a cap on the balance of one address. It is checked against the recipient's balance after the transfer.
- **Liquidity pool (pair)**: an AMM contract such as a PancakeSwap pair. Buys are transfers out of the pair, sells are transfers into it. The pair must be allowed to hold more than the max wallet.
- **Exemptions**: the owner, treasury or vesting contracts need to move large amounts and skip the limits.
- **Basis points**: 1 bps = 0.01%. `totalSupply * 10 / 10_000` is 0.1% of the supply.
- **One-way switch**: a boolean that can be turned off but never on again, so users can verify that a power is gone.

Limits of this technique:

- A buyer can split tokens over many wallets. Launch limits slow whales down, they do not stop a determined one.
- Limits controlled by an owner are a trust risk. A minimum value and a permanent removal function reduce that risk.

Further reading:

- BEP-20 standard: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity function modifiers: https://docs.soliditylang.org/en/v0.8.28/contracts/function-modifiers.html
- Solidity errors and revert: https://docs.soliditylang.org/en/v0.8.28/contracts.html#errors-and-the-revert-statement
