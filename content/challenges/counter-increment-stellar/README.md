# Build an Increment Counter

A counter is the classic first program that changes data on a blockchain. Each call adds one to a number that the contract remembers. In this challenge you build that counter on Stellar and add a way to set it back to zero.

## What you will build

A contract with three functions. `increment` adds one and tells you the new count. `get_count` tells you the count without changing it. `reset` sets the count back to zero.

## What you need to know

- **Soroban**: the smart contract platform of the Stellar blockchain. Contracts are written in Rust.
- **State**: the data a contract remembers between calls. Here the state is one number.
- **Instance storage**: the storage area that belongs to the contract itself. It suits a few small values.
- **Key**: the name a value is saved under. Here the key is the short text `COUNT`.
- **Read, change, write**: local variables vanish when a call ends. To keep a change you must save it back to storage.
- **`u32`**: a whole number from 0 to 4,294,967,295.

## Your task

1. Open `src/lib.rs`.
2. In `get_count`, read the count from instance storage under `COUNT_KEY`. Return 0 if nothing is stored.
3. In `increment`, read the current count the same way.
4. Add one to it.
5. Save the new count back under `COUNT_KEY`.
6. Return the new count.
7. In `reset`, save 0 under `COUNT_KEY`.
8. Delete every `todo!()` line.

## Example

| Call | Returns | Stored count afterwards |
| --- | --- | --- |
| `get_count()` | `0` | nothing stored yet |
| `increment()` | `1` | 1 |
| `increment()` | `2` | 2 |
| `increment()` | `3` | 3 |
| `reset()` | nothing | 0 |
| `increment()` | `1` | 1 |

## Rules

- Use instance storage and the `COUNT_KEY` constant for every read and write.
- `increment` adds exactly one per call.
- `increment` returns the new count, not the old one.
- `get_count` must not change anything.
- Keep the function names and parameters as they are.

## For coders

```rust
pub fn increment(env: Env) -> u32
pub fn get_count(env: Env) -> u32
pub fn reset(env: Env)
```

- Read with `env.storage().instance().get(&COUNT_KEY).unwrap_or(0)`.
- Write with `env.storage().instance().set(&COUNT_KEY, &count)`.
- Give the local variable a type (`let mut count: u32 = ...`) so `get` knows what to decode.
- `reset` can store `&0u32`. Removing the key is also accepted, because the readers default to 0.
- The tests read your source code. They do not run it.
