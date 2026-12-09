# Solution walkthrough: Guestbook with Soroban Vec

## The idea

The whole guestbook is one `soroban_sdk::Vec<String>` saved under a single instance storage key. Every function loads that list. `sign` also changes it and saves it back.

## Step by step

1. **`author.require_auth()` comes first.** The author's address is an input, so anyone could type in somebody else's address. Requiring the signature proves the caller really controls it. The check comes first so an unauthorized call does no work at all.

2. **Empty messages are rejected.** `message.len() == 0` catches them. An empty entry would waste one of the 50 slots and carry no information.

3. **Long messages are rejected.** `message.len() > MAX_MESSAGE_LEN` uses `>` because a message of exactly 64 bytes is allowed. Without this limit, one caller could store a huge string and make every later call more expensive, since the list is loaded each time.

4. **The list is loaded with a default.** `get(&MESSAGES)` returns `None` before the first signature. `unwrap_or(Vec::new(&env))` turns that into an empty list, so the first call needs no special case. `Vec::new` takes `&env` because the SDK vector lives in the Soroban host, not in the contract's own memory. That is also why `std::vec::Vec` cannot be used: the contract is `#![no_std]`.

5. **The cap is checked before pushing.** `messages.len() >= MAX_MESSAGES` uses `>=`. With 50 entries already stored, the next call would be the 51st and must fail with "guestbook full". Using `>` would let it through. The cap keeps instance storage small, which matters because instance storage is read on every call to the contract.

6. **Push, then save.** `push_back` appends to the local copy. The change only reaches the chain when `set(&MESSAGES, &messages)` writes the list back. Forgetting the `set` is the most common bug with stored collections.

7. **`count` and `get` are read-only.** They load the list the same way. `count` returns `len()`, which is 0 for a fresh contract. `get` returns `messages.get(index)`. That method already yields `None` for an index past the end, so the function never panics and needs no manual bounds check.

## Why all checks come before the write

Each check runs before `push_back` and `set`. A failed call therefore leaves the stored list exactly as it was, and the function reads top to bottom as: authorize, validate, load, check capacity, change, save.
