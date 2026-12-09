# Liquidity Locker (BNB Chain / Solidity)

A liquidity locker holds a project's pool (LP) tokens until a date, so buyers can verify on-chain
that the team cannot remove the trading liquidity early.

Concepts used in this challenge:

- **LP tokens**: BEP-20 receipts a DEX pool gives to whoever adds liquidity. Burning them returns the underlying tokens.
- **approve / transferFrom**: the two-step pattern a contract uses to pull tokens from a user who agreed to it.
- **Balance-difference accounting**: read `balanceOf(address(this))` before and after a pull and trust only the difference. This is the standard defence against fee-on-transfer and rebasing tokens.
- **`block.timestamp`**: seconds since 1970 for the current block. Validators can shift it by a few seconds, which does not matter for locks measured in days.
- **Checks, effects, interactions**: validate, update your own storage, and only then call other contracts. It removes reentrancy problems without a lock modifier.
- **Low-level `call` for token transfers**: some older tokens do not return a bool. Decoding the return data only when it exists supports both kinds.

Further reading:

- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity security considerations (reentrancy, checks-effects-interactions): https://docs.soliditylang.org/en/latest/security-considerations.html
- Solidity units and globally available variables (`block.timestamp`, `days`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
