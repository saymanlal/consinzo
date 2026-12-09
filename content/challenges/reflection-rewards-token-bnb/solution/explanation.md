# Solution: Reflection Token

## The idea

Every normal holder stores a share of a large number, `_rTotal`, instead of a token balance. The visible balance is `share / rate` with `rate = reflected supply / token supply`. Taking a fee means deleting some reflected supply: the token supply does not change, the rate falls, and every share is worth more tokens. No loop over holders is needed.

## The rate

`_getCurrentSupply` starts with `(_rTotal, _tTotal)` and subtracts both balances of each excluded account. What is left is the supply held by accounts that earn, in both units, and `_getRate` divides one by the other. Leaving excluded accounts out is what stops a pool from taking a share of the fee.

The function falls back to `(_rTotal, _tTotal)` when the subtraction would underflow, when no earning supply is left, or when the remaining reflected supply is smaller than one "unit" of rate. These guards keep the division safe in extreme states such as every token sitting in excluded accounts.

## _transfer

1. Reject zero addresses, a zero amount and an amount above `balanceOf(from)`.
2. `tFee = tAmount * reflectionFeeBps / BPS`, `tTransferAmount = tAmount - tFee`.
3. Read the rate once and compute `rAmount`, `rFee` and `rTransferAmount = rAmount - rFee`. Using one rate for the whole transfer is essential: the debit and the credit must be measured with the same ruler.
4. Always move reflected units: `_rOwned[from] -= rAmount`, `_rOwned[to] += rTransferAmount`.
5. For an excluded sender also do `_tOwned[from] -= tAmount`; for an excluded recipient also do `_tOwned[to] += tTransferAmount`. This one pair of `if` statements covers all four sender and recipient combinations.
6. `_rTotal -= rFee` and `_tFeeTotal += tFee`. The first line is the reward payment.

The recipient is itself a holder, so it also gets its share of the fee it just paid for. That is why the tests expect slightly more than `amount - fee`.

## excludeFromReward

After the owner and limit checks, the current token balance is frozen into `_tOwned`. From then on `balanceOf` reads `_tOwned`, which only changes when the account sends or receives.

## includeInReward

This is where the classic implementation has a flaw. While an account is excluded, its `_rOwned` still follows its transfers but is recorded at the rates of the past. Rates only fall, so that old number converts to more tokens today than the account really has. Simply clearing `_tOwned` would hand the account every reward it missed, taken from the other holders.

The reference computes `freshR = _tOwned[account] * rate` while the account is still excluded, then sets `_rTotal = _rTotal - _rOwned[account] + freshR` and stores `freshR`. Before the change, the earning supply was `(R - oldR, T - t)`. Afterwards it is `(R - oldR + freshR, T)`, and because `freshR = t * rate`, the ratio is the same. The account returns with exactly its balance and nobody else moves.

The address is removed from `_excluded` with swap-and-pop, which is cheap and keeps the array dense.

## Rounding

All conversions divide and round down, so a balance can be a few wei below the exact figure and the sum of balances can be a few wei below `totalSupply`. Nothing can be gained from it: rounding always favours the contract.
