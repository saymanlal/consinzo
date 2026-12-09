# Solution walkthrough: Daily Check-In

## The idea

The contract keeps two values for every user: the time of their last check-in and their total count. A new check-in is accepted only when at least one day has passed since the stored time.

## Step by step

1. **`user.require_auth()` comes first.** Without it, anyone could check in for any address. That would let a stranger start another user's cooldown, or farm rewards for accounts they do not control. Putting it first means nothing is read or written for an unauthorized call.

2. **The clock is `env.ledger().timestamp()`.** A contract cannot ask the operating system for the time, because every validator must compute the same result. The ledger timestamp is agreed on by the whole network, so it is the only trustworthy clock.

3. **Keys carry the address.** `DataKey::LastCheckIn(user.clone())` and `DataKey::Count(user.clone())` give each user their own storage slots. This is why Alice checking in does not start a cooldown for Bob. `Address` is not `Copy`, so we clone it to build two keys.

4. **The cooldown runs only when a previous time exists.** `get` returns `None` for a first-time user. Using `if let Some(last)` skips the check for them. A tempting shortcut is `unwrap_or(0)`, but then the first check-in would be compared against time zero, which only works by accident.

5. **The comparison is `now < last + DAY_IN_SECONDS`.** This rejects every second up to, but not including, the 86,400th. At exactly 86,400 seconds the check-in succeeds. Writing `<=` would make users wait one extra second, an off-by-one bug.

6. **The check happens before the writes.** A panic rolls back the transaction anyway, but validating first keeps the function easy to read and reason about: check, then change.

7. **Count and time are both saved.** The count uses `unwrap_or(0)` so that a new user starts from zero. The new timestamp replaces the old one, which starts the next 24 hour window.

8. **`streak` is a plain read.** It needs no authorization because it changes nothing, and it returns 0 for users who never checked in.

## Why persistent storage

Instance storage is loaded on every call to the contract, so it should stay small and hold only contract-wide values. Data that grows with the number of users belongs in persistent storage, where each user's entries are separate ledger entries.
