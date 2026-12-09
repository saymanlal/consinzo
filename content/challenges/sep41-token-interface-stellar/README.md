# Implement the SEP-41 Token Interface

Wallets, exchanges and other contracts on Stellar can work with any token as long as it offers the same set of functions with the same names and parameters. That agreed set is called **SEP-41**. In this challenge you build a token that follows it.

## What you will build

A fungible token ("fungible" means every unit is the same, like coins). It can:

- report balances,
- move tokens from one address to another,
- let an owner allow someone else to spend a limited amount for a limited time,
- destroy ("burn") tokens,
- announce every change with an event.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract.
- **Interface**: a fixed list of function names, parameters and return types that other programs rely on.
- **Balance**: how many tokens an address owns.
- **Allowance**: a permission. The owner (`from`) lets another address (`spender`) spend up to some amount of the owner's tokens.
- **Ledger**: Stellar's name for a block. Ledgers are numbered, and a new one closes about every five seconds.
- **Expiration ledger**: the last ledger number on which an allowance can be used.
- **`require_auth()`**: a check that says "this address must have signed this call".
- **Event**: a small message a contract publishes so that wallets and explorers can follow what happened.
- **Panic**: stopping the call with an error. Everything the call did is undone.

## What is already written

Open `src/lib.rs`. The types, `initialize`, `mint`, `decimals`, `name` and `symbol` are complete. So are these helpers:

| Helper | What it does |
| --- | --- |
| `check_nonnegative(amount)` | Panics when `amount` is below 0. |
| `read_balance(&env, &id)` | Returns a balance, 0 if none is stored. |
| `receive_balance(&env, &id, amount)` | Adds to a balance. |
| `spend_balance(&env, &id, amount)` | Takes from a balance. Panics with `insufficient balance`. |
| `read_allowance(&env, &from, &spender)` | Returns an `AllowanceValue`. Its `amount` is 0 when the allowance is missing or expired. |
| `write_allowance(&env, &from, &spender, amount, expiration_ledger)` | Stores an allowance. |

## Your task

Complete one helper and seven interface functions. Each is marked `TODO`.

| # | Function | Who must sign | What it does | Event |
| --- | --- | --- | --- | --- |
| 1 | `spend_allowance` (helper) | nobody | Panics with `insufficient allowance` if the allowance is too small. Otherwise stores the reduced amount with the **same** expiration ledger. | none |
| 2 | `allowance` | nobody | Returns the `amount` of the allowance. | none |
| 3 | `approve` | `from` | Stores a new allowance, replacing the old one. | `approve` |
| 4 | `balance` | nobody | Returns the balance. | none |
| 5 | `transfer` | `from` | Takes `amount` from `from`, gives it to `to`. | `transfer` |
| 6 | `transfer_from` | `spender` | Spends the allowance, then moves the tokens like `transfer`. | `transfer` |
| 7 | `burn` | `from` | Takes `amount` from `from`. Nobody receives it. | `burn` |
| 8 | `burn_from` | `spender` | Spends the allowance, then burns like `burn`. | `burn` |

Every function that changes state follows the same order:

1. `require_auth()` on the right address.
2. `check_nonnegative(amount)`.
3. Change allowance and balances with the helpers.
4. Publish the event.

The events:

| Event | Topics | Data |
| --- | --- | --- |
| transfer | `(symbol_short!("transfer"), from, to)` | `amount` |
| approve | `(symbol_short!("approve"), from, spender)` | `(amount, expiration_ledger)` |
| burn | `(symbol_short!("burn"), from)` | `amount` |

Publish with `env.events().publish(topics, data)`. Then remove every `todo!()` and the `let _ = ...;` lines above them.

## Example

Decimals are ignored here to keep the numbers small. The current ledger is 1000.

```text
mint(ALICE, 100)                              signed by the admin
balance(ALICE)                                -> 100

transfer(ALICE, BOB, 30)                      signed by ALICE -> ok
balance(ALICE)                                -> 70
balance(BOB)                                  -> 30
transfer(ALICE, BOB, -5)                      -> panics, negative amount
transfer(BOB, ALICE, 31)                      signed by BOB -> panics "insufficient balance"

approve(ALICE, CAROL, 50, 2000)               signed by ALICE -> ok
allowance(ALICE, CAROL)                       -> 50
transfer_from(CAROL, ALICE, DAVE, 20)         signed by CAROL -> ok
allowance(ALICE, CAROL)                       -> 30
balance(ALICE)                                -> 50
transfer_from(CAROL, ALICE, DAVE, 31)         -> panics "insufficient allowance"

burn(BOB, 10)                                 signed by BOB -> ok
balance(BOB)                                  -> 20
burn_from(CAROL, ALICE, 30)                   signed by CAROL -> ok
allowance(ALICE, CAROL)                       -> 0

... at ledger 2001 any remaining allowance counts as 0
```

## Rules

- Do not change any signature. Other programs depend on the exact names, parameter order and types.
- In `transfer_from` and `burn_from` only `spender` signs. Do not ask `from` to sign again.
- Spend the allowance before you touch the balance.
- Spending part of an allowance must not change its expiration ledger.
- Spending the whole allowance is allowed.
- Read functions need no signature and publish no event.
- Publish exactly one event per state-changing call, after the state change.
- Use the provided helpers and do not change them.

## How to work on it

1. Run the public checks first. They fail on the untouched starter and each message names what is missing.
2. A good order is: `balance`, `allowance`, `transfer`, `burn`, `approve`, `spend_allowance`, `transfer_from`, `burn_from`.
3. Edit `src/lib.rs` only. `test/TokenTest.ts` is read-only and shows the public checks.
4. Submit when the public checks pass. A stricter hidden suite checks who signs each call, the order of your steps, the exact event shapes and the allowance arithmetic.

## For coders

```rust
pub fn allowance(env: Env, from: Address, spender: Address) -> i128
pub fn approve(env: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32)
pub fn balance(env: Env, id: Address) -> i128
pub fn transfer(env: Env, from: Address, to: Address, amount: i128)
pub fn transfer_from(env: Env, spender: Address, from: Address, to: Address, amount: i128)
pub fn burn(env: Env, from: Address, amount: i128)
pub fn burn_from(env: Env, spender: Address, from: Address, amount: i128)
pub fn decimals(env: Env) -> u32
pub fn name(env: Env) -> String
pub fn symbol(env: Env) -> String
```

- Amounts are `i128`. That is why a negative amount is possible and must be rejected.
- An amount of 0 is valid everywhere. `approve` with 0 removes a permission.
- Call the helpers in the form shown in the starter comments, for example `spend_balance(&env, &from, amount)`. The grader reads your source text and looks for these calls. Comments are ignored.
- This challenge targets soroban-sdk 21.x, where `transfer` takes `to: Address` and events are published with `env.events().publish`.
