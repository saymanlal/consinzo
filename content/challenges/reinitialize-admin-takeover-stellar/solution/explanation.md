# Explanation: Stop the Re-Initialize Admin Takeover

## The bug

```rust
pub fn initialize(env: Env, admin: Address, fee_bps: u32) {
    if fee_bps > MAX_FEE_BPS {
        panic!("fee too high");
    }
    env.storage().instance().set(&DataKey::Admin, &admin);
    env.storage().instance().set(&DataKey::FeeBps, &fee_bps);
}
```

`initialize` is a public function like any other. It writes the admin key and asks nobody for permission. That is fine the first time, because there is no admin yet who could give permission. It is a disaster every time after that: anyone can call it again and name themselves admin.

The other functions are protected correctly. `set_admin` and `set_fee_bps` load the stored admin and call `require_auth()` on it. The attacker simply does not need them. Once `initialize` has replaced the stored admin, those checks protect the attacker.

## The fix

```rust
pub fn initialize(env: Env, admin: Address, fee_bps: u32) {
    if env.storage().instance().has(&DataKey::Admin) {
        panic!("already initialized");
    }
    if fee_bps > MAX_FEE_BPS {
        panic!("fee too high");
    }
    env.storage().instance().set(&DataKey::Admin, &admin);
    env.storage().instance().set(&DataKey::FeeBps, &fee_bps);
}
```

On a fresh contract `has` is `false` and setup continues. After the first successful call `has` is `true` forever, so every later call panics and changes nothing.

## Why each detail matters

- **Guard before the writes.** If the guard came after `set(&DataKey::Admin, ...)`, it would always find an admin, including on the very first call. Placing it first also makes the function easy to review.
- **The right direction.** `if !has { panic }` blocks the honest first call and lets every later call through. Read the condition out loud: "if an admin already exists, stop".
- **Guard on the admin key.** The admin is the value worth stealing and it is never removed. Guarding on a key that some other function can clear would let an attacker clear it and initialize again.
- **Never remove the admin.** A `remove(&DataKey::Admin)` anywhere in the contract resets `has` to `false` and re-opens setup.
- **Keep `set_admin`.** Changing the admin is not the bug. Changing it without the current admin's signature is. `set_admin` loads the stored admin, requires its signature and only then writes.
- **The exact message.** Tools and tests match on `already initialized`, and it tells an honest caller exactly what went wrong.

## Going further

The guard closes re-initialization. A related risk is the gap between deployment and the first `initialize` call: whoever calls first wins. On Soroban the clean answer is a constructor (`__constructor`, available from protocol 22), which runs atomically with deployment. With older SDK versions, deploy and initialize in the same transaction.
