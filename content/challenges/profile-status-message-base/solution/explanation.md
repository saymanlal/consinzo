# Explanation

1. **Storage layout.** `mapping(address => string) private statuses;` gives every address its own slot. No setup is needed: unknown keys already read as `""`.
2. **Writing.** `setStatus` stores `newStatus` under `msg.sender`. Using the caller as the key is the whole access-control story here: there is no way to name another wallet, so no one can overwrite someone else's status.
3. **Reading.** `statusOf` returns `statuses[user]`. It is a `view` function, so reading costs nothing when called offchain.
4. **Why no empty-string check?** An empty status is a valid way to clear your line, so the contract accepts it.
