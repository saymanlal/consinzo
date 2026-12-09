# Solution: Set the Contract Admin Exactly Once

## Approach

### Step 1: check whether setup already happened

```rust
if env.storage().instance().has(&ADMIN_KEY) {
    panic!("already initialized");
}
```

`has` answers one question: is there a value under `ADMIN_KEY`? On a fresh contract the answer is no, so the function continues. After a successful setup the answer is yes, and every later call stops here. A panic aborts the call, so nothing is written.

### Step 2: store the admin

```rust
env.storage().instance().set(&ADMIN_KEY, &admin);
```

This line runs only when the check passed. From now on `has` returns `true`, which is what locks the function.

### Step 3: read the admin

```rust
env.storage().instance().get(&ADMIN_KEY).expect("not initialized")
```

`get` returns `Option<Address>`. If the contract was never initialized there is no admin to return, so `expect` panics with a message that explains why.

## Why each check exists

- **`has` before `set`**: this is the whole protection. Without it, a second caller overwrites the admin and takes control of every admin-only feature built on top.
- **Check first, write second**: if the write came first, the check would always see an admin and the very first call would fail too.
- **The exact message `already initialized`**: other tools and tests match on the message, and it tells the caller precisely what happened.
- **Panic on the "already stored" branch, not the opposite**: reversing the condition would block the first call and allow every later one.
- **Only one write to `ADMIN_KEY` in the whole contract**: a second function that sets or removes the admin would reopen the hole that `initialize` closes.
- **No fallback in `get_admin`**: an address decides who has power. Returning a default would point that power at an address nobody chose.
