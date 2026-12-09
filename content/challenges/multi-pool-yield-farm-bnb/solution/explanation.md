# Solution: Multi-Pool Yield Farm

## The core idea

Paying every staker every block is impossible on-chain. Instead each pool keeps one growing
number, `accRewardPerShare`: the reward one staked token has earned since the pool was created
(scaled by `PRECISION = 1e12`). A user who has had `amount` tokens staked since the very start
would be owed `amount * accRewardPerShare / PRECISION`. Nobody has been there since the start with
an unchanged stake, so each user also stores `rewardDebt`, the part of that product they are not
owed. Pending reward is the difference.

## 1. One function for the accumulator

```solidity
function _currentAccRewardPerShare(PoolInfo storage pool) private view returns (uint256 acc) {
    acc = pool.accRewardPerShare;
    if (block.number > pool.lastRewardBlock && pool.totalStaked != 0 && totalAllocPoint != 0) {
        uint256 blocks = block.number - pool.lastRewardBlock;
        uint256 reward = (blocks * rewardPerBlock * pool.allocPoint) / totalAllocPoint;
        acc += (reward * PRECISION) / pool.totalStaked;
    }
}
```

`updatePool` stores this value and moves `lastRewardBlock`; `pendingReward` uses the same value
without storing it. Because both call the same helper, the view can never disagree with what
`harvest` pays. The two zero checks avoid division by zero: an empty pool earns nothing for those
blocks, and a farm with no allocation points hands out nothing.

Multiplying by `PRECISION` before dividing by `totalStaked` matters. With 10 reward tokens and
1,000,000 staked tokens, `10 / 1_000_000` would be 0 in integer maths.

## 2. Settle before changing the weights

```solidity
updateAllPools();
totalAllocPoint = totalAllocPoint - pools[pid].allocPoint + allocPoint;
pools[pid].allocPoint = allocPoint;
```

`updatePool` uses the current `allocPoint` and `totalAllocPoint` for all blocks since
`lastRewardBlock`. If the owner changed a weight first, the new split would be applied to blocks
that already passed, silently moving earned rewards from one pool's stakers to another's. Updating
every pool first locks the past in at the old weights. `addPool` does the same because adding a
pool raises `totalAllocPoint` for everyone.

## 3. deposit, withdraw, harvest: the same four steps

```solidity
updatePool(pid);
uint256 pending = (user.amount * pool.accRewardPerShare) / PRECISION - user.rewardDebt;
user.amount += amount;            // or -= amount, or unchanged for harvest
pool.totalStaked += amount;
user.rewardDebt = (user.amount * pool.accRewardPerShare) / PRECISION;
// then token transfers
```

1. Bring the pool up to date, so the accumulator covers every block up to now.
2. Work out what the user earned with their **old** amount.
3. Change the amount.
4. Reset the debt with the **new** amount, so from this block on the user earns on the new stake
   and what was just paid cannot be claimed again.

For a first deposit `user.amount` is 0, so pending is 0 and the debt is set to everything the pool
accumulated before the user arrived. That is exactly why a late joiner gets nothing for past
blocks.

All storage writes happen before the token calls. LP tokens are contracts chosen by the owner, and
this order means a token that calls back into the farm sees fully updated state.

## 4. emergencyWithdraw

```solidity
updatePool(pid);
uint256 amount = user.amount;
user.amount = 0;
user.rewardDebt = 0;
pool.totalStaked -= amount;
_safeTransfer(pool.lpToken, msg.sender, amount);
```

No reward token is touched, so this works even when the farm's reward balance is empty and every
other exit reverts with `TransferFailed()`. The pool is still updated first: without that, the
leaver's share of past blocks would be recomputed over the smaller `totalStaked` and handed to the
remaining stakers as a windfall. With it, the forfeited rewards simply stay in the farm.

## Pitfalls

- Using `lpToken.balanceOf(address(this))` instead of `totalStaked`: anyone can send tokens straight
  to the farm and dilute everyone's rewards, and it breaks completely if a pool token is also the
  reward token.
- Resetting `rewardDebt` with the old amount after a deposit: the user is then paid for the new
  tokens as if they had been staked since the pool began.
- Moving `lastRewardBlock` only when rewards were distributed: after an empty period the first
  staker would collect all the rewards of the blocks when nobody was staked.
- Requiring `reward > 0` in `harvest`: harvesting twice in one block should pay 0, not revert.
