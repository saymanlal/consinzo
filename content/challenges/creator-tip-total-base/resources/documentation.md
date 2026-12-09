# Tip Total (Base / Solidity)

Demonstrates `payable` functions, `msg.value`, per-sender accounting with a `mapping(address => uint256)`, and `address(this).balance`.

- Solidity 0.8 checks arithmetic for overflow automatically.
- Public state variables get free getter functions: `totalTips()` and `tippedBy(address)`.
- Reference: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
