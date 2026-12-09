# Fix the Vault Anyone Can Drain

This is a security mission. The contract in front of you already works for honest users, but it has a hole that lets a stranger walk away with other people's tokens. Your job is to find the hole and close it.

## The story

A team launched a small token vault on Stellar. Users deposit tokens, the vault remembers how much each user put in, and later they take their tokens back out. A few days after launch, users started to report that their vault balance was 0 even though they never withdrew anything.

You are the reviewer. The bug is in `src/lib.rs`.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract. It says who someone is.
- **Vault**: a contract that holds tokens for many users and keeps a balance for each of them.
- **`require_auth()`**: a check that says "this address must have signed this call". If it did not, the call stops and nothing is saved.
- **Panic**: stopping the call with an error. Everything the call did is undone.
- **Anyone can call anything**: every public function of a contract can be called by any account in the world, with any arguments. The contract itself has to check who is allowed.

## The contract

| Function | What it does |
| --- | --- |
| `initialize(token)` | Chooses the token the vault holds. Works once. |
| `deposit(from, amount)` | Pulls `amount` tokens from `from` into the vault and adds them to `from`'s vault balance. |
| `withdraw(owner, to, amount)` | Lowers `owner`'s vault balance by `amount` and sends the tokens to `to`. |
| `balance(id)` | Returns the vault balance of `id`. |

## The attack

```text
deposit(from = ALICE, amount = 500)   signed by ALICE   -> ok
balance(ALICE)                                          -> 500

withdraw(owner = ALICE, to = MALLORY, amount = 500)   signed by MALLORY only
                                                        -> ok (this is the bug)
balance(ALICE)                                          -> 0
```

Mallory never asked Alice. She simply wrote Alice's address into the `owner` argument, and the contract believed her.

## Your task

1. Open `src/lib.rs` and read `deposit` and `withdraw` side by side.
2. Work out which address gives something up in `withdraw`.
3. Make `withdraw` require that address's signature.
4. Put the check at the very start of the function, before any balance is read or written and before any tokens move.
5. Leave everything else as it is.

After your fix the attack above must fail, and this must still work:

```text
withdraw(owner = ALICE, to = ALICE, amount = 200)   signed by ALICE -> ok
withdraw(owner = ALICE, to = BOB,   amount = 300)   signed by ALICE -> ok, Alice chose to pay Bob
```

## Rules

- Do not change any function name, parameter or return type.
- Do not add or remove public functions.
- The signature must come from `owner`. The receiver `to` does not need to sign.
- The check must run on every call. Do not put it inside an `if`.
- Keep the existing checks (`amount must be positive`, `insufficient balance`) and the existing accounting.
- `balance` stays a free, public read.

## How to work on it

1. Press **Run** to execute the public checks. At the start one of them fails and tells you what is missing.
2. Edit `src/lib.rs` only. The file `test/VaultTest.ts` is read-only and shows you the public checks.
3. Press **Submit** when the public checks pass. A stricter hidden suite then checks that the right address signs, that the check comes first and that nothing else was broken.

## For coders

```rust
pub fn deposit(env: Env, from: Address, amount: i128)
pub fn withdraw(env: Env, owner: Address, to: Address, amount: i128)
pub fn balance(env: Env, id: Address) -> i128
```

- `Address::require_auth()` panics unless that address authorised this exact call with these arguments.
- Authorising the wrong address is as bad as authorising nobody. An attacker can always sign for an address they control.
- Grading inspects your source text. Comments are ignored, so the fix must be real code.
