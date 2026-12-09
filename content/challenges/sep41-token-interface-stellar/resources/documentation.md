# Reference: the SEP-41 token interface

## The interface

```rust
pub trait TokenInterface {
    fn allowance(env: Env, from: Address, spender: Address) -> i128;
    fn approve(env: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32);
    fn balance(env: Env, id: Address) -> i128;
    fn transfer(env: Env, from: Address, to: Address, amount: i128);
    fn transfer_from(env: Env, spender: Address, from: Address, to: Address, amount: i128);
    fn burn(env: Env, from: Address, amount: i128);
    fn burn_from(env: Env, spender: Address, from: Address, amount: i128);
    fn decimals(env: Env) -> u32;
    fn name(env: Env) -> String;
    fn symbol(env: Env) -> String;
}
```

## Who signs

| Function | Signer |
| --- | --- |
| `approve`, `transfer`, `burn` | `from` |
| `transfer_from`, `burn_from` | `spender` |
| `allowance`, `balance`, `decimals`, `name`, `symbol` | nobody |

## Events

```rust
// transfer and transfer_from
env.events().publish((symbol_short!("transfer"), from, to), amount);

// approve
env.events().publish((symbol_short!("approve"), from, spender), (amount, expiration_ledger));

// burn and burn_from
env.events().publish((symbol_short!("burn"), from), amount);
```

The first argument is a tuple of topics, the second is the data. `symbol_short!` accepts names of up to 9 characters.

## Allowances and ledgers

```rust
let now: u32 = env.ledger().sequence();
```

An allowance is valid while `expiration_ledger >= now`. After that it counts as 0. Storing a non-zero allowance whose expiration ledger is already in the past is an error.

## Storage layout used in this challenge

| Data | Storage | Key |
| --- | --- | --- |
| Admin, decimals, name, symbol | instance | `DataKey::Admin`, ... |
| Balance per address | persistent | `DataKey::Balance(Address)` |
| Allowance per (owner, spender) | temporary | `DataKey::Allowance(AllowanceKey)` |

## Further reading

- SEP-41: https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0041.md
- Token interface: https://developers.stellar.org/docs/tokens/token-interface
- Tokens example contract: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/tokens
