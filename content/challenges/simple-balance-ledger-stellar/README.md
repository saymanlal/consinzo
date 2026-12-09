# A Simple Token Balance Ledger

A token is just a number written next to your name. The blockchain keeps a list that says who owns how much, and a smart contract decides how that list may change. In this challenge you write that list and its rules: a very small token ledger.

## What you will build

A contract with three functions:

- `mint` creates new tokens and gives them to someone.
- `balance` tells anyone how many tokens an address owns.
- `transfer` moves tokens from one address to another.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract, like a username on the blockchain.
- **Ledger**: a list of balances, one per address.
- **Mint**: to create new tokens out of nothing and add them to a balance.
- **Persistent storage**: the contract's long-term saved data. It is the right place for per-user data such as balances.
- **Storage key**: the name under which a value is saved. Here the key is `DataKey::Balance(address)`, so every address gets its own entry.
- **`require_auth()`**: a check that says "this address must have signed this call". If it did not, the call stops.
- **Panic**: stopping the call with an error. Everything the call did is undone.
- **`i128`**: a very large whole number type. Soroban tokens use it for amounts.

## Your task

Open `src/lib.rs` and complete the three functions marked `TODO`.

1. In `balance`, read the value saved under `DataKey::Balance(id)` in persistent storage. Return `0` if nothing is saved.
2. In `mint`, panic with `"amount must be positive"` if `amount` is zero or less.
3. Still in `mint`, add `amount` to the receiver's balance and save it.
4. In `transfer`, call `from.require_auth()` first.
5. In `transfer`, panic with `"amount must be positive"` if `amount` is zero or less.
6. In `transfer`, panic with `"insufficient balance"` if the sender owns less than `amount`.
7. In `transfer`, subtract `amount` from the sender, add it to the receiver, and save both balances.
8. Remove every `todo!()`.

## Example

```text
balance(ALICE)                 -> 0
mint(ALICE, 100)
balance(ALICE)                 -> 100
transfer(ALICE, BOB, 30)  signed by ALICE
balance(ALICE)                 -> 70
balance(BOB)                   -> 30
transfer(ALICE, BOB, 500) signed by ALICE -> panics with "insufficient balance"
transfer(ALICE, BOB, 0)   signed by ALICE -> panics with "amount must be positive"
transfer(ALICE, BOB, 10)  signed by BOB   -> fails, ALICE did not sign
```

## Rules

- Do not change the `DataKey` enum or the function signatures.
- Keep balances in persistent storage, under `DataKey::Balance(Address)`.
- Run every check before you save anything.
- You may add private helper functions.

## For coders

Signatures:

```rust
pub fn mint(env: Env, to: Address, amount: i128)
pub fn balance(env: Env, id: Address) -> i128
pub fn transfer(env: Env, from: Address, to: Address, amount: i128)
```

Edge cases:

- An address that never received tokens has no storage entry. Treat it as `0` with `unwrap_or(0)`.
- `amount <= 0` is rejected in both `mint` and `transfer`. A negative transfer would move tokens backwards.
- Sending your whole balance is allowed: the check is `balance < amount`, not `<=`.
- Sending to yourself must leave the balance unchanged. Write the sender's new balance before you read the receiver's, so the second read sees the first write.

Simplification: `mint` has no access control in this exercise so you can focus on storage and transfers. A real token would let only an admin mint.

Grading inspects your source text. Comments are ignored, so the logic must be real code.
