# Profile Status (Base / Solidity)

Demonstrates a `mapping(address => string)` keyed by `msg.sender`, `calldata` string parameters, and `view` getters.

- Mappings return the zero value for unknown keys. For `string` that is `""`.
- Writing `statuses[msg.sender] = newStatus;` copies the calldata string into storage.
- Reference: https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
