# Protect a Setting with require_auth

A smart contract is a small program that lives on a blockchain. Anyone in the world can call it. That is a problem when the contract has a setting that only one person should change. In this challenge you protect a fee setting so that only the contract's admin can change it.

## What you will build

A fee contract with two functions:

- `set_fee` changes the fee, but only when the admin has signed the call.
- `get_fee` tells anyone the current fee.

The function `initialize`, which saves the admin, is already written for you.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract, like a username on the blockchain.
- **Admin**: the one address that is allowed to change settings.
- **Storage**: the contract's saved data. It stays there between calls.
- **Instance storage**: a storage area for small values that belong to the whole contract, such as settings.
- **`require_auth()`**: a check that says "this address must have signed this call". If it did not, the call stops and nothing is saved.
- **Panic**: stopping the call with an error. Everything the call did is undone.

## Your task

Open `src/lib.rs` and complete the two functions marked `TODO`.

1. In `set_fee`, read the admin address from instance storage under `DataKey::Admin`.
2. If no admin is stored yet, stop the call with a panic.
3. Call `require_auth()` on the admin you just read.
4. If `new_fee` is greater than `MAX_FEE` (1000), panic with the message `"fee too high"`.
5. Save `new_fee` in instance storage under `DataKey::Fee`.
6. In `get_fee`, return the saved fee. If no fee was ever saved, return `0`.
7. Remove every `todo!()`.

## Example

```text
initialize(admin = ALICE)
get_fee()                    -> 0
set_fee(250)  signed by ALICE -> ok
get_fee()                    -> 250
set_fee(250)  signed by BOB   -> fails, BOB is not the admin
set_fee(1001) signed by ALICE -> panics with "fee too high"
set_fee(1000) signed by ALICE -> ok, 1000 is still allowed
```

## Rules

- Do not change `initialize`, `DataKey` or `MAX_FEE`.
- Do not add parameters to `set_fee`. The admin must come from storage.
- Call `require_auth()` before you save anything.
- Keep the fee in instance storage.

## For coders

Signatures:

```rust
pub fn set_fee(env: Env, new_fee: u32)
pub fn get_fee(env: Env) -> u32
```

Edge cases:

- `set_fee` before `initialize`: the admin lookup returns `None`. Unwrap it with `.unwrap()` or `.expect("not initialized")` so the call panics. Never fall back to a default address.
- `new_fee == 1000` is valid. Only values strictly above `MAX_FEE` are rejected.
- `get_fee` is a read-only view. It needs no authorisation and must not write.

Why the admin is loaded from storage: `require_auth()` only proves that *the given address* signed. If the address came from a caller-supplied argument, any caller could pass their own address and pass the check.

Grading inspects your source text. Comments are ignored, so the logic must be real code.
