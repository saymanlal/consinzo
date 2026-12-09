# Reference Solution Explanation

## Root cause

The farm stakes and rewards the same token, and both piles sit at the farm's address. The starter
uses `token.balanceOf(address(this))` as the size of the staking pool, which mixes three things:

1. users' stakes,
2. reward tokens added with `fund`,
3. tokens anyone sent to the address with a plain `transfer`.

Rewards per staked token are `reward * PRECISION / totalStaked`. With an inflated denominator every
staker earns too little, and the rest of the emission is assigned to nobody. An attacker can push
the denominator as high as they like with a donation.

The second flaw is that emissions are not tied to the reserve. `_newRewards` returns
`elapsed * rewardPerSecond` whether or not those tokens were funded, and `rewardReserve` is never
reduced. When the funded tokens run out, `harvest` and `withdraw` still transfer "rewards", and
the only tokens left to transfer are other users' stakes. The last users to leave cannot be paid.

## Fix

### 1. Track stakes in storage

```solidity
uint256 public totalStaked;
// deposit:  totalStaked += amount;
// withdraw: totalStaked -= amount;
```

A public state variable has the same getter (`totalStaked()`) as the old function, so the
interface does not change. Only `deposit` and `withdraw` can change it. `fund` and direct transfers
no longer have any effect on how rewards are shared.

### 2. Cap emissions by the reserve

```solidity
function _newRewards() internal view returns (uint256 reward) {
    if (block.timestamp <= lastRewardTime || totalStaked == 0) return 0;
    reward = (block.timestamp - lastRewardTime) * rewardPerSecond;
    if (reward > rewardReserve) reward = rewardReserve;
}
```

### 3. Spend the reserve when rewards are assigned

```solidity
function updatePool() public {
    uint256 reward = _newRewards();
    if (reward > 0) {
        rewardReserve -= reward;
        accRewardPerShare += (reward * PRECISION) / totalStaked;
    }
    lastRewardTime = block.timestamp;
}
```

Rewards now move from one bucket (`rewardReserve`) to another (owed to stakers through
`accRewardPerShare`). Nothing is created. `pendingReward` calls the same `_newRewards`, so the view
and the payout always agree.

## Why the farm is solvent now

The farm's tokens are split into three parts: stakes (`totalStaked`), unassigned reserve
(`rewardReserve`) and rewards already assigned to stakers. Each token that enters goes into exactly
one part, and each payout comes out of the part it belongs to. Integer division rounds
`accRewardPerShare` down, so stakers are assigned slightly less than was taken from the reserve,
never more. Therefore `balanceOf(farm) >= totalStaked + rewardReserve` after every call.

## Pitfalls

- `totalStaked = balanceOf(this) - rewardReserve` looks like a shortcut, but donations and rewards
  that are assigned and not yet harvested are still counted as stake.
- Capping only in `updatePool` leaves `pendingReward` showing rewards that will never be paid.
- Reverting when the reserve is empty would lock `withdraw`, because it calls `updatePool`. Cap the
  reward instead, so users can always get their stake back.
- Real farms avoid this whole class of bug by using a different reward token, or by holding
  rewards in a separate contract. When that is not possible, internal accounting is required.
