# Referral Registry (BNB Chain / Solidity)

Concepts used in this challenge:

- `mapping(address => address)` to link a user to the person who invited them, and `mapping(address => uint256)` for counters.
- Default values: an unwritten mapping slot returns `address(0)` or `0`, which lets you detect "not set yet" without an extra boolean.
- Custom errors (`error AlreadySet();`) with `if (...) revert AlreadySet();`. They are cheaper than revert strings and tests can match them by selector.
- Events with `indexed` parameters (`event ReferrerSet(address indexed user, address indexed referrer)`) so explorers and dapps can filter referrals by user or by referrer.
- Write-once storage: a value that, once written, is guarded by a check so it can never be overwritten.

Further reading:

- Solidity custom errors: https://docs.soliditylang.org/en/v0.8.28/contracts/errors.html
- Solidity events: https://docs.soliditylang.org/en/v0.8.28/contracts/events.html
- Deploying on BNB Smart Chain: https://docs.bnbchain.org/bnb-smart-chain/developers/deploy/remix/
