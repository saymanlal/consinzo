# Set the Contract Admin Exactly Once

Many contracts have an admin: one account that is allowed to do special things such as changing settings. The admin is chosen when the contract is set up. If that setup step can be repeated, anyone can run it again and make themselves the admin. In this challenge you write a setup function that works once and never again.

## What you will build

A contract with two functions. `initialize` records who the admin is, but only the first time it is called. `get_admin` tells you who the admin is.

## What you need to know

- **Soroban**: the smart contract platform of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract on Stellar. It says who someone is.
- **Admin**: the address with special rights over a contract.
- **Initialize**: a setup function meant to be called once, right after the contract is created.
- **Instance storage**: the storage area that belongs to the contract itself. Settings such as the admin live here.
- **`has`**: a storage call that answers yes or no: is there a value under this key?
- **Panic**: stopping the contract call with an error. Nothing is changed when a call panics.

## Your task

1. Open `src/lib.rs`.
2. In `initialize`, first check whether an admin is already stored under `ADMIN_KEY`.
3. If one is stored, panic with the message `already initialized`.
4. Otherwise save `admin` in instance storage under `ADMIN_KEY`.
5. In `get_admin`, return the stored address.
6. Make `get_admin` panic with a clear message when no admin is stored.
7. Delete every `todo!()` line.

## Example

| Call | Result |
| --- | --- |
| `get_admin()` on a fresh contract | panics, for example with `not initialized` |
| `initialize(ALICE)` | succeeds |
| `get_admin()` | `ALICE` |
| `initialize(BOB)` | panics with `already initialized` |
| `get_admin()` | still `ALICE` |

## Rules

- The check must come before the write.
- The panic message for a second call is exactly `already initialized`.
- The admin is written in `initialize` only. No other function may change or remove it.
- `get_admin` must not invent an address. It fails when there is none.
- Keep the function names and parameters as they are.

## For coders

```rust
pub fn initialize(env: Env, admin: Address)
pub fn get_admin(env: Env) -> Address
```

- Check with `env.storage().instance().has(&ADMIN_KEY)`.
- Write with `env.storage().instance().set(&ADMIN_KEY, &admin)`.
- `get` returns `Option<Address>`. Use `.expect("not initialized")` or an equivalent clear panic.
- Both `if ... { panic!("already initialized") }` and `assert!(!..., "already initialized")` are accepted.
- This challenge does not ask for `admin.require_auth()`. That is a separate topic.
- The tests read your source code. They do not run it.
