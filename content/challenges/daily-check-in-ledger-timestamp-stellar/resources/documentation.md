# Daily Check-In Reference (Stellar Soroban)

## Reading the time

```rust
let now: u64 = env.ledger().timestamp();
```

The value is the close time of the current ledger in Unix seconds. Every node sees the same value, so it is safe to use in contract logic. It moves forward in steps of a few seconds, not continuously.

## Per-user storage keys

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    LastCheckIn(Address),
    Count(Address),
}
```

A variant that carries an `Address` produces a different storage slot for every user.

## Persistent storage

```rust
let stored: Option<u64> = env.storage().persistent().get(&key);
env.storage().persistent().set(&key, &value);
```

`get` returns `None` when the key was never written.

## Authorization

```rust
user.require_auth();
```

The call fails unless `user` signed this invocation. Put it at the top of every function that changes a user's data.

## Further reading

- https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
- https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
