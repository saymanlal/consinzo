# Soroban Poll Reference

## Authorization
`address.require_auth()` aborts the call unless the owner of `address` authorized it. Call it before reading or writing state.

## Ledger sequence
`env.ledger().sequence()` returns the current ledger number as a `u32`. It increases by one with every closed ledger, which makes it a simple and manipulation-resistant deadline.

## Storage
- `env.storage().instance()` holds contract-wide configuration: `.set(&key, &value)`, `.get(&key)` (returns `Option<T>`), `.has(&key)`.
- `env.storage().persistent()` holds per-key entries with the same methods, plus `.extend_ttl(&key, threshold, extend_to)`.

## Keys with data
A `#[contracttype]` enum can carry values, so `DataKey::Voted(address)` and `DataKey::Tally(index)` give one storage entry per voter and per option.

## Errors
A `#[contracterror]` enum with `#[repr(u32)]` lets functions return `Result<T, Error>`. When a function returns `Err`, every storage change made during the call is rolled back.

## Links
- https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
- https://developers.stellar.org/docs/build/smart-contracts/example-contracts/errors
