# Reference: authorisation in a Soroban vault

## Requiring a signature

```rust
pub fn spend(env: Env, owner: Address, amount: i128) {
    owner.require_auth();
    // from here on, `owner` has agreed to this call with these arguments
}
```

`require_auth()` panics unless the address authorised this exact contract call. For a normal account that means a signature in the transaction. For a contract address it means that contract is the direct caller.

`require_auth()` does not decide who should be allowed. You decide that by choosing which address to call it on.

## Who has to sign?

| Function changes | Address that must sign |
| --- | --- |
| A user's balance goes down | that user |
| A contract-wide setting | the stored admin |
| A balance goes up only | usually nobody, or the payer |

## Per-user balances

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Balance(Address),
}

let key = DataKey::Balance(owner.clone());
let balance: i128 = env.storage().persistent().get(&key).unwrap_or(0);
env.storage().persistent().set(&key, &(balance - amount));
```

## Sending tokens from a contract

```rust
use soroban_sdk::token;

let client = token::Client::new(&env, &token_address);
client.transfer(&env.current_contract_address(), &to, &amount);
```

The token contract checks that the sender authorised the transfer. When the sender is the calling contract itself, that check passes automatically.

## Further reading

- Auth example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
- Authorization: https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization
- `Address` API: https://docs.rs/soroban-sdk/latest/soroban_sdk/struct.Address.html
