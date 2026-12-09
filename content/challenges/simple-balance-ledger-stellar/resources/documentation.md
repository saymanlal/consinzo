# Reference: per-user data in Soroban persistent storage

## Keys that carry data

A `#[contracttype]` enum variant can hold a value. That gives every user their own storage entry:

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Balance(Address),
}

let key = DataKey::Balance(user.clone());
```

## Reading and writing persistent storage

```rust
let current: i128 = env.storage().persistent().get(&key).unwrap_or(0);
env.storage().persistent().set(&key, &(current + amount));
```

`get` returns `Option<T>`. `unwrap_or(0)` turns "no entry yet" into a balance of zero.

## Which storage type to pick

| Storage | Use it for |
| --- | --- |
| `instance()` | Small values shared by the whole contract, such as an admin or a setting |
| `persistent()` | Data that must not be lost, one entry per user, such as balances |
| `temporary()` | Data that may expire, such as short-lived approvals |

## Authorisation

```rust
from.require_auth();
```

This panics unless `from` signed the call. Always call it before moving a user's funds.

## Further reading

- Tokens example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/tokens
- Storage example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/storage
