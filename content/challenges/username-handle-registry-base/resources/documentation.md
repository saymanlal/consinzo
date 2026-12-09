# Username Registry (Base / Solidity)

Covers `mapping(string => address)` and `mapping(address => string)`, measuring text with `bytes(s).length`, and enforcing uniqueness in both directions with custom errors.

- Solidity strings are UTF-8 bytes. `bytes(s).length` counts bytes, so `"é"` is 2 bytes and most emoji are 4.
- A string mapping key is stored by its keccak256 hash; you cannot list all keys, only look up the ones you know.
- Name services on Base follow the same idea at larger scale: a name resolves to an address and an address resolves back to its primary name.

References:
- https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types
- https://docs.soliditylang.org/en/v0.8.28/contracts/errors.html
