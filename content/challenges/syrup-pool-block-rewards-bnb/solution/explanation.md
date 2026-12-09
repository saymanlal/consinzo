# Solution: Syrup Pool with Per-Block Rewards

## The accounting

The pool never visits its stakers. It keeps `accRewardPerShare`, the total reward one staked token has earned since the pool began, scaled by `PRECISION`. A user's pending reward is

```
amount * accRewardPerShare / PRECISION - rewardDebt
```

where `rewardDebt` is the value of the first term at the user's last interaction. Subtracting it removes everything that was earned before the user joined and everything already paid.

## _getMultiplier

`to` is capped at `endBlock`. If `from` is at or past that capped value the result is 0, otherwise `to - from`. The start needs no special case: `lastRewardBlock` begins at `startBlock`, so `from` is never earlier.

## updatePool

- Return early when `block.number <= lastRewardBlock`. This covers a second call in the same block and any call before the start block.
- When `totalStaked` is zero, only move `lastRewardBlock`. There is nobody to credit and dividing by zero would revert. The rewards of those blocks are not carried over.
- Otherwise `accRewardPerShare += blocks * rewardPerBlock * PRECISION / totalStaked`, and `lastRewardBlock = block.number`.

## pendingReward

The same calculation, done on a local copy of `accRewardPerShare`, because a view function cannot write. Without the simulated update the function would show stale numbers between transactions.

## deposit and withdraw

Both follow one fixed order:

1. `updatePool()`, so the counter includes every block up to now.
2. `_harvest(user)`, which pays `pending` using the stake the user had during those blocks.
3. Change `user.amount` and `totalStaked`, and move the staked tokens.
4. `user.rewardDebt = user.amount * accRewardPerShare / PRECISION`.

Step 4 is what stops double payment and what stops a late joiner from collecting history: right after it, pending is exactly zero. `withdraw` checks `amount > user.amount` first and reverts with `InsufficientStake()`.

The stake and `totalStaked` are updated before the staked token is called, so the pool's own numbers are consistent by the time tokens move.

## emergencyWithdraw

It reads the stake, zeroes `amount` and `rewardDebt`, lowers `totalStaked` and sends the stake back. It deliberately skips `updatePool` and `_harvest`. If the reward token is paused, broken or simply used up, `deposit` and `withdraw` would revert when they try to pay, and this function is then the only way out.

## Why the budget is never exceeded

Each update distributes at most `blocks * rewardPerBlock`, and only for blocks up to `endBlock`. Every division rounds down, so the sum of all payouts is at most `rewardPerBlock * (endBlock - startBlock)`. The difference is a few wei of dust that stays in the pool.

## Common wrong turns

- Updating `user.amount` before harvesting pays past blocks at the new, larger stake.
- Forgetting the `totalStaked == 0` branch makes the first deposit revert.
- Not capping at `endBlock` promises rewards the pool does not hold, and the last users to withdraw cannot be paid.
- Reading `stakedToken.balanceOf(address(this))` instead of `totalStaked` lets anyone dilute rewards by sending tokens straight to the pool.
