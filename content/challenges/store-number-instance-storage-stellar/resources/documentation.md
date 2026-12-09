# Soroban Instance Storage Reference

## Reaching storage

Every contract function can take an `Env` argument. Storage is reached with `env.storage()`. Soroban offers three kinds:

| Kind | Call | Typical use |
| --- | --- | --- |
| Instance | `env.storage().instance()` | A few small values shared by the whole contract |
| Persistent | `env.storage().persistent()` | Per-user data that must be kept |
| Temporary | `env.storage().temporary()` | Short-lived data that may expire |

This challenge uses instance storage only.

## Writing and reading

```rust
env.storage().instance().set(&KEY, &value);            // write, replaces any old value
let found: Option<u32> = env.storage().instance().get(&KEY); // read
```

`get` returns an `Option`. Use `unwrap_or(default)` to pick a value for the empty case.

## Keys

`symbol_short!("NUMBER")` builds a `Symbol` at compile time. A short symbol holds at most 9 characters from `a-z`, `A-Z`, `0-9` and `_`.

## Further reading

- https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
- https://docs.rs/soroban-sdk/latest/soroban_sdk/storage/struct.Instance.html
