# A Guestbook Using Soroban Vec

A guestbook is a list that visitors add a short note to. In this challenge you build one as a smart contract on Stellar. Anyone can sign it, and anyone can read it. Storing data on a blockchain costs money, so the book also has limits: notes must be short and the book holds at most 50 of them.

## What you will build

A Soroban contract with three functions:

- `sign` adds a message to the book.
- `count` tells how many messages the book holds.
- `get` returns one message by its position.

## What you need to know

- **Smart contract**: a program that is stored on a blockchain and runs the same way for everyone.
- **Soroban**: the smart contract platform of the Stellar network. Contracts are written in Rust.
- **`no_std`**: Soroban contracts are built without the Rust standard library, so `std::vec::Vec` and `std::string::String` are not available.
- **`soroban_sdk::Vec`**: the growable list type provided by the Soroban SDK. You create one with `Vec::new(&env)`.
- **`soroban_sdk::String`**: the text type provided by the Soroban SDK. Its `len()` is measured in bytes.
- **Instance storage**: a small key-value store that belongs to the contract as a whole. It is loaded on every call.
- **Address**: the on-chain identity of a user or a contract.
- **`require_auth`**: a call that stops the function unless the given address signed the request.
- **`Option`**: a Rust value that is either `Some(value)` or `None` (nothing there).

## Your task

Open `src/lib.rs` and complete the three functions.

1. In `sign`, call `author.require_auth()` first.
2. Reject an empty message with `panic!("empty message")`.
3. Reject a message longer than `MAX_MESSAGE_LEN` (64 bytes) with `panic!("message too long")`.
4. Load the list from instance storage under the `MESSAGES` key. Use `unwrap_or(Vec::new(&env))` so a missing list becomes an empty one.
5. If the list already holds `MAX_MESSAGES` (50) entries, stop with `panic!("guestbook full")`.
6. Add the message with `push_back` and save the list back to instance storage.
7. In `count`, return the length of the list. Return 0 when nothing is stored.
8. In `get`, return the message at `index`, or `None` if there is no such position.
9. Remove every `todo!()`.

## Example

| Call | Result |
| --- | --- |
| `count()` | `0` |
| `sign(alice, "gm")` | ok |
| `sign(bob, "hello from Bob")` | ok |
| `count()` | `2` |
| `get(0)` | `Some("gm")` |
| `get(7)` | `None` |
| `sign(alice, "")` | fails with "empty message" |
| the 51st `sign` | fails with "guestbook full" |

## Rules

- Edit only `src/lib.rs`.
- Keep the function names and parameters as they are.
- Keep the messages in a `soroban_sdk::Vec<String>`. Do not use `std` or `alloc` collections.
- Keep the list in instance storage under the `MESSAGES` key.
- Use the exact panic messages given above.
- Your tests are source checks. Code inside comments does not count.

## For coders

```rust
pub fn sign(env: Env, author: Address, message: String)
pub fn count(env: Env) -> u32
pub fn get(env: Env, index: u32) -> Option<String>
```

- `String::len()` and `Vec::len()` both return `u32`.
- Boundaries: a 64 byte message is valid, a 65 byte one is not. The 50th message is accepted, the 51st is not. Use `>` for the length check and `>=` for the capacity check.
- `Vec::get(i)` returns `Option<T>`. Do not unwrap it in `get`.
- The Vec you read from storage is a local copy. Nothing changes on chain until you call `set` again.
- Do all checks before `push_back`, so a rejected call leaves the book untouched.
- A list stored in instance storage is loaded on every call. That is fine here only because the list is capped at 50 short entries.
