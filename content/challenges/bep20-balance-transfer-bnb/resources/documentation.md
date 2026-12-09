# Simple BEP-20 Balances and Transfer (BNB Chain / Solidity)

BEP-20 is BNB Smart Chain's token standard. It is the same interface as Ethereum's ERC-20, so
everything you learn here also works on other EVM chains.

Concepts used in this challenge:

- **`mapping(address => uint256)`**: a table from wallet address to token balance. Every address starts at 0.
- **`constructor`**: runs once at deployment. Here it mints the whole supply to `msg.sender`.
- **`immutable`**: a value set once in the constructor and never changed. `totalSupply` is immutable because this token has no mint or burn.
- **Custom errors** (`error ZeroAddress();`): cheaper than revert strings and can carry values, for example `InsufficientBalance(available, needed)`.
- **Events** (`event Transfer(...)`): log entries that wallets and block explorers such as BscScan read to show token history. Minting is shown as a `Transfer` from `address(0)`.

Further reading:

- Solidity errors and revert: https://docs.soliditylang.org/en/v0.8.28/contracts.html#errors-and-the-revert-statement
- Solidity events: https://docs.soliditylang.org/en/v0.8.28/contracts.html#events
- Deploying on BNB Smart Chain with Remix: https://docs.bnbchain.org/bnb-smart-chain/developers/deploy/remix/
