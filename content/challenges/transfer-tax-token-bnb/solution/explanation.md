# Solution: Token with a Transfer Tax

## _transfer

The two guard checks are given: no transfers to the zero address, and the sender must hold at least `amount`.

1. **Compute the tax.** `tax = (amount * taxBps) / BPS_DENOMINATOR`, but only when neither side is exempt (`!isTaxExempt[from] && !isTaxExempt[to]`). Checking both sides matters: a liquidity pair or the owner must be able to both send and receive without a fee, and a buy from an exempt pair should not be taxed. Multiplying before dividing keeps precision. Rounding down means the treasury may get slightly less on tiny transfers, never more.
2. **Debit the full amount.** `balanceOf[from] -= amount`. The sender pays what they asked to send.
3. **Credit the recipient.** `balanceOf[to] += amount - tax` and emit `Transfer(from, to, amount - tax)`.
4. **Credit the treasury.** If `tax > 0`, `balanceOf[treasury] += tax` and emit `Transfer(from, treasury, tax)`. A second event lets wallets and explorers explain where the missing tokens went.

Because `received + tax == amount`, the total of all balances is unchanged, so `totalSupply` stays correct. Putting the logic in `_transfer` means `transferFrom` gets exactly the same behaviour. `transferFrom` spends the full `amount` from the allowance, which is right: the owner authorised moving that many tokens out of their wallet.

## setTaxBps

Protected by `onlyOwner`. It reverts with `TaxTooHigh` when `newBps > MAX_TAX_BPS`. The cap is a promise to holders: even a compromised or malicious owner cannot raise the tax above 10% and trap everyone. It emits `TaxBpsUpdated(old, new)` before storing the value.

## setTaxExempt

Protected by `onlyOwner`, since exemptions decide who pays. It stores the flag and emits `TaxExemptUpdated` so changes are visible on-chain.
