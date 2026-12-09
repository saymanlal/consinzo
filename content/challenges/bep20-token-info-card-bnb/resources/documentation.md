# Token Info Card (BNB Chain / Solidity)

BEP-20 is the fungible token standard of BNB Smart Chain. Besides the ERC-20 style functions, it lists optional metadata (`name`, `symbol`, `decimals`) and a BNB specific `getOwner()` that returns the token owner. Explorers such as BscScan read these to display the token.

Concepts used here:
- Constructor arguments copied into private state variables.
- `view` getters for stored values and a `pure` getter for a constant (`decimals`).
- `msg.sender` inside the constructor is the deployer; inside a later call it is that call's sender.

References:
- BEP-20 standard: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity contracts: https://docs.soliditylang.org/en/v0.8.28/contracts.html
