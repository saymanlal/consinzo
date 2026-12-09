# Owner-Only Fee Setting (Base / Solidity)

Covers recording an owner with `msg.sender` in a `constructor`, guarding an admin function with a custom error (`error NotOwner(); ... revert NotOwner();`), bounding a configurable value, and basis-point maths (`amount * bps / 10000`).

- Custom errors are cheaper than revert strings and are matched by their 4-byte selector, for example `TipFeeConfig.NotOwner.selector`.
- Solidity 0.8 reverts automatically on overflow, so `amount * feeBps` is safe for any realistic amount.
- Base is an OP Stack layer 2: the same Solidity code and the same access-control patterns apply as on Ethereum.

References:
- https://docs.soliditylang.org/en/v0.8.28/contracts/errors.html
- https://docs.base.org/
