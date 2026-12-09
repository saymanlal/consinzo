# Post Feed (Base / Solidity)

Demonstrates event declaration with `indexed` topics, `emit`, sequential ids from a counter, and returning a value from a state-changing function.

- Up to three parameters of an event can be `indexed`; they become log topics apps can filter on.
- Non-indexed parameters such as `string text` are ABI-encoded in the log data.
- Logs are far cheaper than storage, which is why feeds keep the text in events.
- Reference: https://docs.soliditylang.org/en/v0.8.28/contracts.html#events
