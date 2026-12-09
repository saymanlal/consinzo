# Reference: one-time initialization in Soroban

## Asking whether a key exists

```rust
let exists: bool = env.storage().instance().has(&DataKey::Admin);
```

`has` returns `true` when a value is stored under the key and `false` otherwise. It does not read or change the value.

## The one-time guard

```rust
pub fn initialize(env: Env, admin: Address) {
    if env.storage().instance().has(&DataKey::Admin) {
        panic!("already initialized");
    }
    env.storage().instance().set(&DataKey::Admin, &admin);
}
```

The same guard written as an assertion:

```rust
assert!(
    !env.storage().instance().has(&DataKey::Admin),
    "already initialized"
);
```

A panic aborts the call and rolls back every storage change made in it.

## A protected admin handover

```rust
pub fn set_admin(env: Env, new_admin: Address) {
    let admin: Address = env.storage().instance().get(&DataKey::Admin).expect("not initialized");
    admin.require_auth();
    env.storage().instance().set(&DataKey::Admin, &new_admin);
}
```

The difference to `initialize` is the middle line: the current admin must sign.

## Storage keys

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    FeeBps,
}
```

## Further reading

- Storing data: https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
- Auth example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
- Instance storage API: https://docs.rs/soroban-sdk/latest/soroban_sdk/storage/struct.Instance.html
