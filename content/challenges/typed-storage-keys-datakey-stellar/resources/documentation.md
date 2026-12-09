# Typed Storage Keys Reference

## Why an enum

A key can be any value Soroban knows how to encode. Text keys work, but a typo such as `"NMAE"` compiles fine and reads nothing. With an enum, `DataKey::Nmae` does not compile.

## Defining the key type

```rust
use soroban_sdk::contracttype;

#[contracttype]
pub enum DataKey {
    Owner,
    Total,
}
```

`#[contracttype]` generates the conversions between the Rust type and the values Soroban stores. Without it the enum cannot be passed to `set` or `get`.

## Using the keys

```rust
env.storage().instance().set(&DataKey::Total, &100u32);
let total: u32 = env.storage().instance().get(&DataKey::Total).unwrap_or(0);
```

Each variant is a separate slot. Writing `DataKey::Total` never touches `DataKey::Owner`.

## Soroban strings

`soroban_sdk::String` lives in the contract environment. Build one from a Rust literal with:

```rust
let label = String::from_str(&env, "hello");
```

## Further reading

- https://developers.stellar.org/docs/build/smart-contracts/example-contracts/custom-types
- https://docs.rs/soroban-sdk/latest/soroban_sdk/attr.contracttype.html
