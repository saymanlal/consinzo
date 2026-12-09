# Tip with a Memo (Base / Solidity)

Covers `payable` functions and `msg.value`, forwarding ETH with `call{value: ...}("")` and checking its result, emitting an event with `indexed` fields, and the checks-effects-interactions order.

- `transfer` and `send` forward a fixed 2300 gas, which breaks many smart contract wallets; `call` forwards the remaining gas and returns a success flag you must check.
- Indexed event fields become log topics, so indexers can cheaply filter tips by sender or by creator. Strings are kept in the non-indexed data so the full memo stays readable.
- Onchain social apps on Base typically index events like `Tipped` to build activity feeds.

References:
- https://docs.soliditylang.org/en/v0.8.28/security-considerations.html#sending-and-receiving-ether
- https://docs.soliditylang.org/en/v0.8.28/contracts/events.html
