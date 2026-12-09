# Solution walkthrough: constant-product swap maths

## The idea

The pool holds two reserves, `x` and `y`. The rule is that `x * y` must not go down. If a trader adds `dx` to one side, the most the pool can pay from the other side is the `dy` that keeps the product the same:

```text
(x + dx) * (y - dy) = x * y      =>      dy = dx * y / (x + dx)
```

The 0.3% fee is taken from the input. Only `dx * 997 / 1000` counts for pricing. Multiplying top and bottom by 1000 removes the fraction:

```text
dy = dx * 997 * y / (x * 1000 + dx * 997)
```

## Step by step: `get_amount_out`

1. **Reject `amount_in <= 0`.** A zero trade is pointless and a negative one would let a caller move the price backwards. Returns `InvalidAmount`.
2. **Reject empty reserves.** With `reserve_in = 0` or `reserve_out = 0` the formula has no meaning (and could divide by zero). Returns `EmptyReserves`.
3. **`amount_in_with_fee = amount_in.checked_mul(997)`.** Computed once and reused, so the numerator and denominator always agree.
4. **`numerator = amount_in_with_fee.checked_mul(reserve_out)`.**
5. **`denominator = reserve_in.checked_mul(1000)` then `.checked_add(amount_in_with_fee)`.**
6. **Divide.** Integer division drops the remainder. The trader gets slightly less than the exact value and the pool keeps the dust. Rounding the other way would let someone drain the pool one unit at a time.

Every `checked_*` call returns an `Option`. `.ok_or(Error::Overflow)?` turns `None` into a typed error. A caller then sees a clear error code instead of a generic trap.

## Step by step: `swap`

1. **`user.require_auth()` first.** Nobody may trade on behalf of someone else. Doing it first means no work is done for an unauthorised call.
2. **Load both reserves** with `.ok_or(Error::NotInitialized)?`, so an unset pool fails cleanly instead of using a default of zero.
3. **Pick sides from `buy_a`.** Buying A means paying B, so `(reserve_in, reserve_out) = (reserve_b, reserve_a)`. Getting this backwards would price every trade in the wrong direction.
4. **Price the trade** by calling `Self::get_amount_out`. Reusing the function keeps one source of truth for the formula and its input checks.
5. **Slippage check: `amount_out < min_out` returns `SlippageExceeded`.** Prices move between the moment a trader signs and the moment the call runs. `min_out` is the trader's protection against a worse price, including one caused on purpose by a front-runner. The check sits before any write, so a rejected trade leaves the reserves untouched.
6. **New reserves** with `checked_add` (input side) and `checked_sub` (output side).
7. **Invariant check.** `k_before = reserve_in * reserve_out`, `k_after = new_in * new_out`, both with `checked_mul`. If `k_after < k_before` the call fails with `InvariantViolated`. With the correct formula this never triggers, because the fee makes the product grow. It is there as a safety net: if someone later edits the pricing code and makes a mistake, the pool refuses to lose value.
8. **Write both reserves, return `Ok(amount_out)`.** The values are mapped back to A and B with the same `buy_a` test.

## Why the order matters

Soroban rolls back all storage changes when a function returns `Err`, so a late check would still be safe on chain. Putting every check before the first write is still the right habit: it makes the function easy to audit, it stays correct if the code is later refactored into helpers that do not return errors, and it is the checks-effects pattern used across smart-contract platforms.
