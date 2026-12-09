# Constant-Product Swap Reference (Soroban)

## Formula

```text
amount_out = amount_in * 997 * reserve_out / (reserve_in * 1000 + amount_in * 997)
```

- `997 / 1000` is the input after a 0.3% fee.
- Integer division rounds down, which favours the pool.

## Checked arithmetic on `i128`

```rust
let product = a.checked_mul(b).ok_or(Error::Overflow)?;
let sum = a.checked_add(b).ok_or(Error::Overflow)?;
let diff = a.checked_sub(b).ok_or(Error::Overflow)?;
```

Each method returns `Option<i128>`. `ok_or` turns `None` into your error and `?` returns it.

## Instance storage

```rust
let value: i128 = env.storage().instance().get(&DataKey::ReserveA).ok_or(Error::NotInitialized)?;
env.storage().instance().set(&DataKey::ReserveA, &value);
```

## Authorisation

```rust
user.require_auth();
```

Fails the call unless `user` signed for this exact invocation.

## Typed errors

A `#[contracterror]` enum with `#[repr(u32)]` can be returned from contract functions as `Result<T, Error>`. Returning `Err` rolls back every storage change made in the call.

## Further reading

- Liquidity pool example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/liquidity-pool
- soroban-sdk API: https://docs.rs/soroban-sdk/latest/soroban_sdk/
