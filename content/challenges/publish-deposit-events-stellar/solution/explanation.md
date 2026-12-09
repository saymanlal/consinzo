# Explanation: Publish Events from a Contract

## The approach, step by step

1. **Authorise.** `user.require_auth()` makes sure the deposit is really made by `user`.

2. **Validate.** `if amount <= 0 { panic!("amount must be positive"); }` stops zero and negative deposits.

3. **Update the total.** Read the current value with `env.storage().instance().get(&TOTAL).unwrap_or(0)`, then save `current + amount` under the same key.

4. **Publish.** `env.events().publish((symbol_short!("deposit"), user), amount)` emits one event:
   - topic 1 is the label `deposit`, which says what happened,
   - topic 2 is the user, which says who it concerns,
   - the data is the amount.

5. **Read.** `total` returns the stored value or `0`.

## Why each check exists

- **`user.require_auth()`**: the event names a user. Without the check, anyone could publish "ALICE deposited 1,000,000" and apps reading the events would believe it.
- **Positive amount**: a negative deposit would lower the total, and a zero deposit would publish a meaningless event. Both would mislead anything that listens.
- **`unwrap_or(0)`**: before the first deposit there is no stored total. Zero is the natural starting value.
- **The user in the topics**: topics are what indexers filter on. With the user as a topic, a wallet can ask for "all deposit events for this address" without scanning every event.
- **Amount as data, not the total**: a listener can rebuild the total by adding up amounts, but it cannot recover the individual amount from a total alone.

## Why publish last

Soroban discards events from a call that panics, so a wrong order would not leak a false event here. Publishing last is still the right habit. The event then describes state that has already been written, the function reads top to bottom as check, change, announce, and it stays correct if someone later adds logic between the steps.

## A Rust detail

`user` is moved into the topics tuple. That is fine because it is the last use. If you needed `user` afterwards you would pass `user.clone()`.
