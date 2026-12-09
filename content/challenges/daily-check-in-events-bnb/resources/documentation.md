# Daily Check-In (BNB Chain / Solidity)

Events are the main way contracts talk to off-chain apps. An `emit` writes a log entry to the transaction receipt. Up to three parameters can be `indexed`; they become log topics that clients can filter on (for example, all `CheckedIn` events for one user). Non-indexed parameters are ABI-encoded in the log data.

Events are cheap compared to storage, but contracts cannot read logs, so any value the contract itself needs later (here the streak and the last timestamp) must also be stored.

`block.timestamp` is the current block's Unix time in seconds, set by the block producer.

References:
- Events: https://docs.soliditylang.org/en/v0.8.28/contracts.html#events
- Global variables (`block.timestamp`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
