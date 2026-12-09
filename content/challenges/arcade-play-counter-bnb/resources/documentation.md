# Arcade Play Counter (BNB Chain / Solidity)

A per-player counter is the base of many low-fee BNB Chain games and quests. It combines:
- a global `uint256` counter,
- a `mapping(address => uint256)` keyed by `msg.sender`,
- a `view` getter.

Mappings have no length and no "missing key" error: any key that was never written reads as the zero value.

References:
- Mapping types: https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
- Global variables such as `msg.sender`: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
