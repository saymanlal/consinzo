# Use a DataKey Enum for Storage Keys

A contract usually stores more than one thing. Each thing needs its own name, called a key. If you type those names by hand you can misspell one and the mistake goes unnoticed. In this challenge you list all the keys in one place so the compiler can catch such mistakes for you.

## What you will build

A profile contract that remembers a name and an age. Each value is saved under its own key from a list called `DataKey`.

## What you need to know

- **Soroban**: the smart contract platform of the Stellar blockchain. Contracts are written in Rust.
- **Storage key**: the name a value is saved under.
- **Enum**: a Rust type that is one of a fixed list of options. Each option is called a variant.
- **`#[contracttype]`**: a marker that tells Soroban how to turn your type into data it can store. A type needs it to be used as a key.
- **`DataKey`**: the usual name for the enum that lists every storage key of a contract.
- **Instance storage**: the storage area that belongs to the contract itself.
- **Soroban `String`**: the text type contracts use. You create one with `String::from_str(&env, "text")`.

## Your task

1. Open `src/lib.rs`.
2. Define `pub enum DataKey` with two variants, `Name` and `Age`. Put `#[contracttype]` above it.
3. In `set_profile`, save `name` under `DataKey::Name`.
4. In `set_profile`, save `age` under `DataKey::Age`.
5. In `get_name`, read `DataKey::Name`. Return the text `anonymous` if nothing is stored.
6. In `get_age`, read `DataKey::Age`. Return 0 if nothing is stored.
7. Delete every `todo!()` line.

## Example

| Call | Result |
| --- | --- |
| `get_name()` on a fresh contract | `"anonymous"` |
| `get_age()` on a fresh contract | `0` |
| `set_profile("Ada", 36)` then `get_name()` | `"Ada"` |
| `get_age()` | `36` |
| `set_profile("Grace", 45)` then `get_name()` and `get_age()` | `"Grace"` and `45` |

## Rules

- Use the `DataKey` variants as keys. Do not use text keys or `symbol_short!`.
- Use instance storage for both values.
- `set_profile` always replaces both values.
- The getters must never fail. They return the defaults when nothing is stored.
- Keep the function names and parameters as they are.

## For coders

```rust
#[contracttype]
pub enum DataKey { Name, Age }

pub fn set_profile(env: Env, name: String, age: u32)
pub fn get_name(env: Env) -> String
pub fn get_age(env: Env) -> u32
```

- Write with `env.storage().instance().set(&DataKey::Name, &name)`.
- Read with `env.storage().instance().get(&DataKey::Name)`, which returns an `Option`.
- The default name is `String::from_str(&env, "anonymous")`, all lower case.
- You may add `#[derive(Clone)]` to the enum. It is common but not required here.
- The tests read your source code. They do not run it.
