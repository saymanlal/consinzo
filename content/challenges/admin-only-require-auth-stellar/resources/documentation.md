# Reference: authorisation and instance storage in Soroban

## Reading and writing instance storage

```rust
env.storage().instance().set(&key, &value);
let value: Option<u32> = env.storage().instance().get(&key);
let exists: bool = env.storage().instance().has(&key);
```

`get` returns an `Option`. Use `unwrap_or(default)` when a missing value has a sensible default, and `unwrap()` or `expect("message")` when a missing value is an error.

## Requiring a signature

```rust
let who: Address = /* an address you trust */;
who.require_auth();
```

`require_auth()` panics unless `who` authorised this exact contract call. It proves nothing about *which* address should be allowed. That decision is yours, and it is made by choosing where `who` comes from.

## Storage keys

A `#[contracttype]` enum is the usual way to name storage keys:

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Fee,
}
```

## Further reading

- Auth example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
- `Address` API: https://docs.rs/soroban-sdk/latest/soroban_sdk/struct.Address.html
