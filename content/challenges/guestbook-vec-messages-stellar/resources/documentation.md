# Guestbook Reference (Stellar Soroban)

## soroban_sdk::Vec

```rust
use soroban_sdk::{Env, String, Vec};

let mut list: Vec<String> = Vec::new(&env);
list.push_back(message);        // append at the end
let n: u32 = list.len();        // number of entries
let first: Option<String> = list.get(0); // None when out of range
```

Soroban contracts are `#![no_std]`. The standard library `Vec` is not available, and the SDK `Vec` lives in the host environment, which is why it needs `&env` to be created.

## soroban_sdk::String

```rust
let bytes: u32 = message.len();
```

`len()` counts bytes, not characters.

## Instance storage

```rust
let list: Vec<String> = env
    .storage()
    .instance()
    .get(&MESSAGES)
    .unwrap_or(Vec::new(&env));

env.storage().instance().set(&MESSAGES, &list);
```

`get` returns `None` if the key was never written. Values read from storage are copies, so always `set` after changing them.

## Further reading

- https://docs.rs/soroban-sdk/latest/soroban_sdk/struct.Vec.html
- https://developers.stellar.org/docs/build/smart-contracts/getting-started/storing-data
