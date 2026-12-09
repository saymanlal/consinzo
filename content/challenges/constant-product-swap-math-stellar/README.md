# Constant-Product Swap Maths with Slippage Limit

A decentralised exchange lets people trade one token for another without a company in the middle. Instead of matching buyers with sellers, it keeps a pot of two tokens, called a pool, and uses a simple formula to decide the price. In this challenge you write that formula for a Stellar (Soroban) contract in Rust, and the `swap` function that uses it. You also add a safety limit so a trader never receives less than they agreed to.

## What you will build

Two functions inside the `SwapPool` contract in `src/lib.rs`:

- `get_amount_out` answers one question: "if I pay this many tokens in, how many do I get out?"
- `swap` checks the trader's approval, prices the trade, enforces the trader's minimum, and updates the pool's two numbers.

The pool only tracks its two balances (called reserves). Moving the real tokens is left out so you can focus on the maths.

## What you need to know

- **Pool**: a contract that holds two tokens, A and B, so people can trade between them.
- **Reserve**: how much of one token the pool currently holds. This pool stores `ReserveA` and `ReserveB`.
- **Constant product (x*y=k)**: the rule that `reserve_a * reserve_b` must not go down after a trade. Paying tokens in raises one reserve, so the other can only drop by a limited amount.
- **Fee**: the pool keeps 0.3% of what you pay in. In integer maths this is "multiply by 997, divide by 1000".
- **Slippage**: the gap between the price you expected and the price you got, because other trades landed first.
- **`min_out`**: the smallest output the trader accepts. If the pool would pay less, the whole call fails.
- **`i128`**: the 128-bit whole-number type Soroban uses for token amounts. There are no decimals.
- **Checked arithmetic**: methods such as `checked_mul` that return `None` instead of overflowing, so you can return a clear error.
- **Instance storage**: a small key-value store that belongs to the contract. Read with `.get(&key)`, write with `.set(&key, &value)`.
- **`require_auth()`**: asks Soroban to confirm that an address really approved this call.

## Your task

1. In `get_amount_out`, return `Error::InvalidAmount` when `amount_in` is zero or negative.
2. Return `Error::EmptyReserves` when `reserve_in` or `reserve_out` is zero or negative.
3. Compute `amount_in * 997 * reserve_out / (reserve_in * 1000 + amount_in * 997)` using `checked_mul` and `checked_add`. If any step fails, return `Error::Overflow`.
4. Divide and return the result. Integer division drops the remainder, which is what you want.
5. In `swap`, call `user.require_auth()` first.
6. Load both reserves from instance storage. Return `Error::NotInitialized` if they are missing.
7. Pick the input and output side. When `buy_a` is `true` the user pays B and receives A, so B is the input reserve.
8. Price the trade with `Self::get_amount_out`.
9. If the output is below `min_out`, return `Error::SlippageExceeded`. Do this before writing anything.
10. Compute the new reserves: input side plus `amount_in`, output side minus the output.
11. Multiply the reserves before and after. If the product went down, return `Error::InvariantViolated`.
12. Write both new reserves to instance storage and return `Ok(amount_out)`.

## Example

The pool holds 1000 of A and 1000 of B. A user pays 100 of A to buy B (`buy_a = false`).

```text
amount_in_with_fee = 100 * 997            = 99_700
numerator          = 99_700 * 1000        = 99_700_000
denominator        = 1000 * 1000 + 99_700 = 1_099_700
amount_out         = 99_700_000 / 1_099_700 = 90   (90.66 rounded down)

new reserves: A = 1100, B = 910
product before = 1_000_000, product after = 1_001_000  (it grew, good)
```

With `min_out = 90` the swap succeeds and returns `90`. With `min_out = 91` it fails with `SlippageExceeded` and the reserves stay at 1000 and 1000.

## Rules

- Do not change the function names, parameters or the `Error` and `DataKey` enums.
- Use `checked_mul`, `checked_add`, `checked_sub` for every calculation. Plain `*`, `+`, `-` are not accepted in the two functions.
- Never round the output up. The leftover fraction stays in the pool.
- No floating-point numbers.
- Remove every `todo!()`.

## For coders

```rust
pub fn get_amount_out(amount_in: i128, reserve_in: i128, reserve_out: i128) -> Result<i128, Error>
pub fn swap(env: Env, user: Address, buy_a: bool, amount_in: i128, min_out: i128) -> Result<i128, Error>
```

- `get_amount_out` takes no `Env`. Soroban allows contract functions without it, and `swap` calls it as `Self::get_amount_out(...)`.
- Returning `Result<T, Error>` from a `#[contractimpl]` function makes Soroban roll back the call and report the error code when you return `Err`.
- Map overflow with `.ok_or(Error::Overflow)?`.
- Order inside `swap`: auth, load, price, slippage check, invariant check, writes. Every check must come before the first `.set(...)` so a failed trade changes nothing.
- The fee makes the product grow slightly on each trade. The invariant check is a safety net: it must hold for any future change to the pricing code.
- Edge cases to think about: `amount_in = 0`, a negative `amount_in`, an output that rounds down to `0` (allowed only if `min_out` is `0` or less), and very large inputs that overflow `i128`.
- The grader reads your source code. It does not compile or run it, so keep the code well-formed and keep brackets balanced.
