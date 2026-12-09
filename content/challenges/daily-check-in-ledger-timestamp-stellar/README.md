# Daily Check-In Using the Ledger Timestamp

Many apps reward you for coming back every day. In this challenge you build that rule as a smart contract on Stellar. The contract remembers when each user last checked in. It only accepts a new check-in after a full day has passed. A blockchain has no wall clock, so you will read the time from the network itself.

## What you will build

A small Soroban contract with two functions:

- `check_in` records a visit for a user and returns how many times that user has checked in so far.
- `streak` returns that same number without changing anything.

## What you need to know

- **Smart contract**: a program that is stored on a blockchain and runs the same way for everyone.
- **Soroban**: the smart contract platform of the Stellar network. Contracts are written in Rust.
- **Ledger**: one "page" of the Stellar blockchain. A new ledger closes every few seconds.
- **Ledger timestamp**: the time the current ledger closed, in seconds since 1 January 1970. You read it with `env.ledger().timestamp()`.
- **Address**: the on-chain identity of a user or a contract.
- **`require_auth`**: a call that stops the function unless the given address signed the request.
- **Persistent storage**: the contract's long-lived key-value store. It is the right place for data that belongs to one user.
- **Storage key**: the name under which a value is saved. Here the key includes the user's address, so every user gets their own slot.

## Your task

Open `src/lib.rs` and complete the two functions.

1. In `check_in`, call `user.require_auth()` first.
2. Read the current time with `env.ledger().timestamp()`.
3. Read the user's last check-in time from persistent storage under `DataKey::LastCheckIn(user)`.
4. If a last time exists and fewer than `DAY_IN_SECONDS` seconds have passed, stop with `panic!("too early")`.
5. Read the user's count from `DataKey::Count(user)`. Use 0 if nothing is stored. Add 1.
6. Save the new count and the current time, each under its own key.
7. Return the new count.
8. In `streak`, return the stored count for the user, or 0 if they never checked in.
9. Remove every `todo!()`.

## Example

| Time (seconds) | Call | Result |
| --- | --- | --- |
| 1,000 | `check_in(alice)` | returns `1` |
| 50,000 | `check_in(alice)` | fails with "too early" |
| 50,000 | `check_in(bob)` | returns `1` (Bob has his own timer) |
| 87,400 | `check_in(alice)` | returns `2` (exactly 86,400 seconds later) |
| 87,400 | `streak(alice)` | returns `2` |

## Rules

- Edit only `src/lib.rs`.
- Keep the function names and parameters as they are.
- Use the `DataKey` enum from the starter for both stored values.
- Store per-user data in persistent storage, not instance storage.
- The error message must be exactly `too early`.
- Your tests are source checks. Code inside comments does not count.

## For coders

```rust
pub fn check_in(env: Env, user: Address) -> u32
pub fn streak(env: Env, user: Address) -> u32
```

- `env.ledger().timestamp()` returns a `u64`.
- `env.storage().persistent().get(&key)` returns `Option<V>`. A missing last check-in means "first visit", so skip the cooldown check in that case.
- The cooldown boundary is inclusive: `now == last + 86_400` must succeed. Reject only while `now < last + DAY_IN_SECONDS`.
- Do the cooldown check before any write, so a rejected call changes nothing.
- `streak` is read-only. It needs no auth and must not write to storage.
- `Address` is not `Copy`. Use `user.clone()` when you build more than one key from it.
