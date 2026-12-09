# Solution: Build an Increment Counter

## Approach

The whole state is one `u32` under one key. Every function either reads it, writes it, or both.

### Step 1: `get_count`

```rust
env.storage().instance().get(&COUNT_KEY).unwrap_or(0)
```

`get` returns `Option<u32>`. Before the first `increment` there is nothing stored, so `unwrap_or(0)` supplies the starting value.

### Step 2: `increment`

```rust
let mut count: u32 = env.storage().instance().get(&COUNT_KEY).unwrap_or(0);
count += 1;
env.storage().instance().set(&COUNT_KEY, &count);
count
```

1. Read the current count, with the same default as `get_count`.
2. Add one to the local copy.
3. Save the local copy. Without this line the change disappears when the call ends.
4. Return the local copy, which now holds the new count.

Calling it three times therefore reads 0, 1, 2 and returns 1, 2, 3.

### Step 3: `reset`

```rust
env.storage().instance().set(&COUNT_KEY, &0u32);
```

Storing 0 means the next `increment` reads 0 and returns 1. The `u32` suffix tells Rust which integer type to store, so it matches what the readers decode.

## Why each check exists

- **Default of 0 on every read**: a fresh contract has no stored count. Without a default the first call would panic.
- **Read before write in `increment`**: the new value must be built from the stored one. Saving a fixed number would make every call return the same result.
- **Exactly one addition of 1**: the task is a counter that steps by one. Adding more, or adding twice, breaks the 1, 2, 3 sequence.
- **Return the new count**: callers rely on the returned number matching what `get_count` reports right after.
- **`get_count` never writes**: a read that changes state would make the count drift just by looking at it.
- **`reset` does not add anything**: it must leave the stored count at exactly 0.
- **Instance storage only**: reading from one storage kind and writing to another would silently lose the count.
