# One-Time Initialization Reference

## Why a guard is needed

A Soroban contract function can be called by anyone, any number of times. A setup function that simply writes the admin can be called again by an attacker, who then replaces the admin with their own address.

## Checking for a key

```rust
let exists: bool = env.storage().instance().has(&KEY);
```

`has` does not decode the value. It only reports whether the key is present.

## The check-then-write pattern

```rust
if env.storage().instance().has(&KEY) {
    panic!("already set");
}
env.storage().instance().set(&KEY, &value);
```

The order matters. Checking after writing would always find the key.

## Reading a value that must exist

```rust
let owner: Address = env.storage().instance().get(&KEY).expect("not set");
```

`expect` returns the stored value, or panics with the message when the key is missing. For a value with no meaningful default, failing loudly is the correct behaviour.

## Addresses

`soroban_sdk::Address` identifies an account or a contract. It can be stored and loaded like any other value.

## Further reading

- https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
- https://docs.rs/soroban-sdk/latest/soroban_sdk/struct.Address.html
