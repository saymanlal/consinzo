# Explanation: Implement the SEP-41 Token Interface

## The pattern

Every state-changing function in the reference has the same four parts, in the same order:

```rust
pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
    from.require_auth();                    // 1. who agreed to this?
    check_nonnegative(amount);              // 2. is the input sane?

    spend_balance(&env, &from, amount);     // 3. change state
    receive_balance(&env, &to, amount);
    env.events()                            // 4. tell the world
        .publish((symbol_short!("transfer"), from, to), amount);
}
```

Once you have this one, the others are variations.

## The functions

**`balance` and `allowance`** only read. `balance` returns `read_balance(&env, &id)`. `allowance` returns `read_allowance(&env, &from, &spender).amount`. The helper already turns an expired allowance into 0, so the view never reports a permission that can no longer be used.

**`approve`** is signed by the owner `from`. It overwrites the stored allowance with `write_allowance` and publishes `("approve", from, spender)` with `(amount, expiration_ledger)` as data.

**`spend_allowance`** is the heart of delegated spending:

```rust
fn spend_allowance(env: &Env, from: &Address, spender: &Address, amount: i128) {
    let allowance = read_allowance(env, from, spender);
    if allowance.amount < amount {
        panic!("insufficient allowance");
    }
    write_allowance(
        env,
        from,
        spender,
        allowance.amount - amount,
        allowance.expiration_ledger,
    );
}
```

**`transfer_from`** is `transfer` with two differences: `spender` signs, and `spend_allowance` runs before the balance moves. The event is the same `transfer` event, because for anyone following balances the result is the same.

**`burn`** is `transfer` without a receiver: `spend_balance` only, then `("burn", from)` with `amount`.

**`burn_from`** combines the two ideas: `spender` signs, `spend_allowance`, `spend_balance`, `burn` event.

## Why each check exists

- **The owner signs direct calls.** Without `from.require_auth()` in `transfer`, `burn` and `approve`, anyone could move, destroy or give away anyone else's tokens.
- **The spender signs delegated calls.** In `transfer_from` the owner is usually not present. That is the whole point of an allowance. The owner's consent was given in `approve` and is enforced by `spend_allowance`. Asking `from` to sign again would make allowances useless. Asking nobody would let any third party use an allowance that was meant for one spender.
- **`check_nonnegative`.** Amounts are signed integers. A transfer of `-10` would pass the balance check, add 10 to the sender and take 10 from the receiver. Rejecting negative amounts closes that door.
- **Allowance before balance.** If the allowance were not reduced, a single `approve` for 10 tokens could be used over and over. Reducing it first, before balances change, keeps the function easy to review.
- **`<` and not `<=`.** A spender with an allowance of 50 may spend exactly 50.
- **Same expiration ledger.** A partial spend must not shorten or extend the permission. The owner chose the deadline, and only another `approve` may change it.
- **Expired means zero.** `read_allowance` returns 0 after the expiration ledger, so `spend_allowance` fails with `insufficient allowance` for any positive amount. No extra check is needed.
- **One event, after the change.** Indexers rebuild balances from events. A missing event makes the token invisible to them, a duplicate one makes their numbers wrong.
- **Views are free.** `balance` and `allowance` need no signature and write nothing. Other contracts call them all the time.

## Notes on the real standard

- The allowance lives in temporary storage with a TTL that matches its expiration. That is how the official example token does it: an expired permission simply disappears.
- Newer SDK versions (23 and later) change `transfer` to accept `to: MuxedAddress` and publish events through `#[contractevent]` types. The logic is the same.
- A production token would also extend the TTL of balance entries and of the contract instance.
