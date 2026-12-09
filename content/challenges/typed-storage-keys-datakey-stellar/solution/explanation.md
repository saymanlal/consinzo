# Solution: Use a DataKey Enum for Storage Keys

## Approach

### Step 1: define the keys

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Name,
    Age,
}
```

The enum lists every slot the contract uses. `#[contracttype]` makes it convertible to the values Soroban stores, which is what allows `&DataKey::Name` to be passed as a key. `#[derive(Clone)]` is a common companion and harmless here.

### Step 2: write both values

```rust
env.storage().instance().set(&DataKey::Name, &name);
env.storage().instance().set(&DataKey::Age, &age);
```

Two values, two keys, two writes. `set` replaces whatever was there, so calling `set_profile` again updates both fields.

### Step 3: read with defaults

```rust
env.storage().instance().get(&DataKey::Name)
    .unwrap_or_else(|| String::from_str(&env, "anonymous"))
```

```rust
env.storage().instance().get(&DataKey::Age).unwrap_or(0)
```

`get` returns an `Option`. For the age, `unwrap_or(0)` is enough. For the name, the default is a Soroban `String`, which has to be created inside the environment with `String::from_str(&env, ...)`. `unwrap_or_else` builds it only when it is actually needed.

## Why each check exists

- **`#[contracttype]` on `DataKey`**: without it the enum has no storage encoding and the contract does not compile.
- **Both variants present**: each stored value needs its own slot. One shared key would make the second write erase the first.
- **Name under `Name`, age under `Age`**: swapping them compiles if the types happen to line up at the call site, but the getters then decode the wrong data and fail.
- **Getters read their own key only**: `get_name` reading `DataKey::Age` would try to decode a number as text.
- **Defaults instead of `unwrap()`**: the getters must work on a fresh contract, before any profile exists.
- **No guard in `set_profile`**: the task requires that an update replaces both values. A `has` check would freeze the first profile.
- **No `symbol_short!` keys**: the point of the exercise is that all keys come from one typed list.
