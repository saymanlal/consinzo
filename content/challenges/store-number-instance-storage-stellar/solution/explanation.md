# Solution: Store and Read a Number in Instance Storage

## Approach

The contract keeps exactly one value, so one storage key is enough. Both functions use the same key, `NUMBER_KEY`.

### Step 1: write the value

```rust
env.storage().instance().set(&NUMBER_KEY, &value);
```

`env.storage().instance()` selects instance storage. `set` takes a reference to the key and a reference to the value. If a value already exists under that key it is replaced, which is why a second `set_number` call overwrites the first one. No `if` is needed.

### Step 2: read the value with a default

```rust
env.storage().instance().get(&NUMBER_KEY).unwrap_or(0)
```

`get` returns `Option<u32>`. On a fresh contract nothing has been stored, so the result is `None`. `unwrap_or(0)` converts `None` into 0 and `Some(n)` into `n`. Rust infers the `u32` type from the function's return type.

## Why each check exists

- **Instance storage and the exact key**: writing and reading must target the same place, otherwise the getter never sees the saved value.
- **`unwrap_or(0)` instead of `unwrap()`**: `unwrap()` panics on `None`, so the contract would fail for every caller until someone calls `set_number`. A getter should be safe to call at any time.
- **No guard in the setter**: the task says a later call overwrites the earlier value. A `has` check or an `if` would block that.
- **The getter never writes**: reading must not change state. A read that writes costs more and surprises callers.
- **No `todo!()`**: `todo!()` panics at run time, so any function that still contains it is unfinished.
