# Store and Read a Number in Instance Storage

A smart contract is a small program that lives on a blockchain. Most contracts need to remember something between calls. In this challenge you teach a Stellar contract to remember one number and to give it back when asked.

## What you will build

A contract with two functions. One saves a number. The other returns the saved number, or 0 if no number was ever saved.

## What you need to know

- **Soroban**: the smart contract platform of the Stellar blockchain. Contracts are written in Rust.
- **Storage**: the place where a contract keeps data between calls. It works like a dictionary of keys and values.
- **Instance storage**: the part of storage that belongs to the contract itself. It is a good fit for a few small values.
- **Key**: the name a value is saved under. Here the key is the short text `NUMBER`.
- **`Env`**: the object Soroban hands to every function. You reach storage through it.
- **`Option`**: a Rust type that is either `Some(value)` or `None`. Reading storage returns an `Option` because the value may not exist.

## Your task

1. Open `src/lib.rs`.
2. In `set_number`, save `value` in instance storage under `NUMBER_KEY`.
3. In `get_number`, read the value stored under `NUMBER_KEY`.
4. Make `get_number` return 0 when nothing is stored yet.
5. Delete every `todo!()` line.

## Example

| Call | Result |
| --- | --- |
| `get_number()` on a fresh contract | `0` |
| `set_number(7)` then `get_number()` | `7` |
| `set_number(42)` then `get_number()` | `42` |

The second `set_number` replaces the first value. Only the latest number is kept.

## Rules

- Use instance storage, not persistent or temporary storage.
- Use the `NUMBER_KEY` constant for both writing and reading.
- `get_number` must never fail. It returns 0 when there is no value.
- Keep the function names and parameters as they are.

## For coders

```rust
pub fn set_number(env: Env, value: u32)
pub fn get_number(env: Env) -> u32
```

- Write with `env.storage().instance().set(&NUMBER_KEY, &value)`.
- `get` returns `Option<u32>`. Finish the read with `unwrap_or(0)`.
- `set_number` has no condition: it always overwrites.
- The tests read your source code. They do not run it, so keep the calls in the shape shown above.
