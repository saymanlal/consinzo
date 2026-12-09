# Solution: Anti-Whale Launch Limits for a BEP-20 Token

## 1. The checks live in `_transfer`

```solidity
if (limitsActive && !isLimitExempt[from] && !isLimitExempt[to]) {
    if (amount > maxTxAmount) revert MaxTxExceeded(amount, maxTxAmount);
    if (!isPool[to]) {
        uint256 newBalance = balanceOf[to] + amount;
        if (newBalance > maxWalletAmount) revert MaxWalletExceeded(newBalance, maxWalletAmount);
    }
}
```

`transfer` and `transferFrom` both call `_transfer`, so one block of code covers both. A token that
checks only in `transfer` is bypassed by anyone who approves a second address and calls
`transferFrom`.

The outer condition answers "do the limits apply at all?". They do not when the launch phase is
over (`limitsActive` is false) or when either side is exempt. The owner must be exempt, otherwise
it could not move the large amounts needed to fund the liquidity pool.

## 2. Size first, then wallet

The transfer size check needs only the amount. The wallet check needs the recipient's balance after
the transfer, which is `balanceOf[to] + amount`. Comparing `amount` alone against `maxWalletAmount`
is a common mistake: a buyer could then fill a wallet with many small transfers.

Both comparisons use `>`, so the limit value itself is still allowed.

## 3. Why the pool skips only the wallet rule

A liquidity pool holds a large share of the supply. If the max wallet rule applied to it, no one
could sell. So a pool is allowed to receive any balance. It is not fully exempt: a buy is a
transfer from the pool to a user, and that transfer is still checked against both rules. That is
the whole point of the limits.

## 4. `setLimits` protects holders from the owner

```solidity
if (!limitsActive) revert LimitsAlreadyRemoved();
uint256 floor = minLimit();
if (maxTxAmount_ < floor || maxWalletAmount_ < floor) revert LimitTooLow();
```

Without a floor, the owner could set `maxTxAmount` to 0 and nobody except exempt accounts could
sell. That is a known way to build a honeypot token. The floor of 0.1% of the supply keeps the
limits usable as launch protection and useless as a trap.

## 5. `removeLimits` is one way

```solidity
if (!limitsActive) revert LimitsAlreadyRemoved();
limitsActive = false;
```

There is no function that sets `limitsActive` back to true. Holders can read the contract and know
that after removal the owner can never restrict trading again. `setLimits` also reverts after
removal, so the stored numbers cannot change in a way that would mislead anyone reading them.

## Checks before effects

All checks run before the two balance writes. A transfer that reverts changes nothing, and the sum
of all balances always equals `totalSupply`.
