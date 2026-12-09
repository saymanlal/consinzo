# Explanation: Fix the Vault Anyone Can Drain

## The bug

`withdraw` takes the address whose balance is reduced as an ordinary argument:

```rust
pub fn withdraw(env: Env, owner: Address, to: Address, amount: i128) {
    if amount <= 0 { panic!("amount must be positive"); }
    let balance = read_balance(&env, &owner);
    ...
    write_balance(&env, &owner, balance - amount);
    token_client(&env).transfer(&env.current_contract_address(), &to, &amount);
}
```

Nothing in this function proves that `owner` agreed to the call. An argument is just data chosen by the caller. Mallory passes Alice's address as `owner` and her own address as `to`, and the vault pays her with Alice's deposit.

`deposit` does not have the problem because it starts with `from.require_auth()`.

## The fix

One line, at the top:

```rust
pub fn withdraw(env: Env, owner: Address, to: Address, amount: i128) {
    owner.require_auth();
    ...
}
```

`require_auth()` makes the Soroban host check that `owner` authorised this exact call: this contract, this function, these arguments. If Alice did not sign, the call panics and every change is rolled back.

## Why each detail matters

- **`owner`, not `to`.** `to.require_auth()` looks like a fix and passes a naive test, but the attacker controls `to` and happily signs. The address that must sign is the one that loses something.
- **Not the vault itself.** The token transfer out of the vault is already authorised by the vault, because the vault is the direct caller of the token contract. That says nothing about whether the owner agreed.
- **First line of the function.** A panic rolls the whole call back, so a late check would still protect the funds here. Putting it first is still the right habit: a reviewer can see at a glance that no path skips it, and it stays correct when the function later grows more logic.
- **Unconditional.** A check inside `if owner != to { ... }` or similar leaves a path with no authorisation. Every withdrawal needs the owner's signature.
- **Arguments are covered.** The signature covers `to` and `amount` too. Mallory cannot take a signed "withdraw 10 to Alice" and replay it as "withdraw 500 to Mallory".
- **`balance` stays open.** Reading public state needs no signature. Adding one would break wallets and other contracts that only want to look.

## The general lesson

For every function that changes state, ask: whose assets or rights change, and where does the code prove that this party agreed? If the answer is "an address taken from the arguments", there must be a `require_auth()` on exactly that address.
