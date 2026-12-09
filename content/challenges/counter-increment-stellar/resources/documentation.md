# Soroban Counter Reference

## The read, change, write pattern

A contract function starts with no memory of earlier calls. Anything it needs must be loaded from storage, and anything it wants to keep must be saved again.

```rust
let mut count: u32 = env.storage().instance().get(&KEY).unwrap_or(0); // read
count += 1;                                                            // change
env.storage().instance().set(&KEY, &count);                            // write
```

## Returning a value

The last expression of a Rust function, written without a semicolon, is its return value:

```rust
pub fn answer() -> u32 {
    42
}
```

## Integer overflow

Soroban contracts are normally built with `overflow-checks = true` in the release profile. With that setting `count += 1` panics instead of wrapping when the value is already `u32::MAX`.

## Further reading

- https://developers.stellar.org/docs/build/smart-contracts/example-contracts/storage
- https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
