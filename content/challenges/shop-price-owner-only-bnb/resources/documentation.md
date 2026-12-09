# Shop Price Tag (BNB Chain / Solidity)

Owner-only setters are the most common access control pattern in Solidity. The deployer is captured in the constructor and every sensitive function compares `msg.sender` against it.

Custom errors (Solidity 0.8.4+) such as `error NotOwner();` are raised with `revert NotOwner();`. They are cheaper than revert strings and let tests and front ends match the exact 4-byte selector.

A revert undoes every state change of the call, so a refused `setPrice` leaves `priceWei` untouched.

References:
- Errors and revert: https://docs.soliditylang.org/en/v0.8.28/contracts.html#errors-and-the-revert-statement
- Function modifiers: https://docs.soliditylang.org/en/v0.8.28/contracts.html#function-modifiers
