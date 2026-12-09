# Farm Accounting When the Reward Token Is the Staked Token (BNB Chain / Solidity)

Most farms on BNB Chain follow the MasterChef design made popular by PancakeSwap. This page
explains the parts used in the challenge.

## MasterChef reward math

The farm hands out `rewardPerSecond` tokens each second, shared by stake. Updating every user every
second would cost too much gas, so the farm keeps one number for the whole pool:

```text
accRewardPerShare += reward * PRECISION / totalStaked      (on every pool update)
pending(user)      = user.amount * accRewardPerShare / PRECISION - user.rewardDebt
user.rewardDebt    = user.amount * accRewardPerShare / PRECISION   (after every user action)
```

`rewardDebt` removes the rewards a user has already received, and the rewards that were earned by
others before the user joined.

## Why `balanceOf(address(this))` is dangerous

A contract's token balance can change without any of its functions being called: anyone can
`transfer` tokens to it. A balance is also one number for everything the contract holds. If
different piles of the same token must be kept apart (stakes, rewards, fees), the contract has to
count each pile itself in storage.

Known results of using the balance as the pool size:

- **Reward dilution**: reward tokens or donations inflate the denominator.
- **Inflated rewards**: with fee-on-transfer or deflationary tokens the balance can be far below
  the recorded stakes, which makes `accRewardPerShare` jump. Several BNB Chain farms were drained
  this way.
- **Insolvency**: rewards and stakes are paid from the same balance, so paying too many rewards
  spends deposits.

## The invariant

```text
token.balanceOf(farm) >= totalStaked + rewardReserve
```

Everything above that line is either rewards already assigned to stakers, rounding dust, or
donations.

Further reading:

- BEP-20 standard: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
