# Background: multisig wallets

- A multisig ("multi-signature") wallet is a contract that holds funds for a group. No single member can spend: a payment needs confirmations from at least `threshold` of the `N` members. This is usually written "M-of-N", for example 2-of-3.
- The wallet is a small state machine. A request starts as `PENDING` and ends as either `EXECUTED` or `CANCELLED`. Once it has left `PENDING` nothing may change it again.
- Confirmations belong to members, not to calls. The contract must remember *who* confirmed so that one member calling `confirm` twice does not count as two approvals.
- Requests should expire. An old, half-confirmed request that can still be completed months later is a risk: the group may have changed its mind. On NEAR the current time is `near.blockTimestamp()`, in nanoseconds.
- On NEAR the account that called your method is `near.predecessorAccountId()`. Use it for every membership check. `near.signerAccountId()` is the account that signed the original transaction and may be several contracts away.
- Collections such as `LookupMap` store each entry under its own storage key, so reading one confirmation does not load all of them.
