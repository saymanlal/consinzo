# Publish Events from a Contract

A smart contract cannot send a notification to your phone or your website. What it can do is leave a public note on the blockchain that says "this just happened". These notes are called events. Apps watch for them to update what they show. In this challenge you make a deposit counter announce every deposit.

## What you will build

A contract with two functions:

- `deposit` records that a user deposited an amount, and publishes an event about it.
- `total` tells anyone the sum of all deposits so far.

No real money moves in this exercise. The contract only counts.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract, like a username on the blockchain.
- **Event**: a public record that a contract publishes during a call. Other programs can read it later.
- **Topics**: short labels attached to an event. Apps use them to find the events they care about.
- **Data**: the value the event carries, here the deposited amount.
- **`symbol_short!`**: a Rust macro that makes a short text label (up to 9 characters) for use as a topic or key.
- **Instance storage**: a storage area for small values that belong to the whole contract.
- **`require_auth()`**: a check that says "this address must have signed this call".
- **Panic**: stopping the call with an error. Everything the call did is undone, including events.

## Your task

Open `src/lib.rs` and complete the two functions marked `TODO`.

1. In `deposit`, call `user.require_auth()`.
2. Panic with `"amount must be positive"` if `amount` is zero or less.
3. Read the running total from instance storage under the key `TOTAL`. Use `0` if nothing is saved.
4. Save the total plus `amount` back under `TOTAL`.
5. Publish an event with the topics `(symbol_short!("deposit"), user)` and `amount` as the data.
6. In `total`, return the saved total, or `0` if nothing is saved.
7. Remove every `todo!()`.

## Example

```text
total()                         -> 0
deposit(ALICE, 40) signed by ALICE
    event: topics = ("deposit", ALICE), data = 40
total()                         -> 40
deposit(BOB, 10)   signed by BOB
    event: topics = ("deposit", BOB), data = 10
total()                         -> 50
deposit(BOB, 0)    signed by BOB -> panics, no event, total stays 50
```

## Rules

- Do not change the `TOTAL` key or the function signatures.
- The event data is the deposited `amount`, not the new total.
- Publish exactly one event per successful deposit.
- Check the amount before you save or publish anything.

## For coders

Signatures:

```rust
pub fn deposit(env: Env, user: Address, amount: i128)
pub fn total(env: Env) -> i128
```

The publish call:

```rust
env.events().publish((symbol_short!("deposit"), user), amount);
```

Edge cases and details:

- `amount <= 0` panics. Zero is rejected as well as negatives.
- `user` is moved into the topics tuple. If you need it afterwards, pass `user.clone()` instead.
- `total` is a read-only view: no authorisation, no writes, no events.
- A panic rolls back events too. Checking first is still the right order: it keeps the function easy to read and correct if it grows later.

Grading inspects your source text. Comments are ignored, so the logic must be real code.
