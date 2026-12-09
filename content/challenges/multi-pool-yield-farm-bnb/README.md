# Multi-Pool Yield Farm with Allocation Points

Decentralised exchanges on BNB Smart Chain want people to keep their tokens in the trading pools. To reward them, the exchange runs a **yield farm**: you stake (deposit) your pool tokens in the farm, and every new block the farm hands out a fixed number of reward tokens to the stakers. Stake more, or stake longer, and you earn more.

Big farms have many pools (one for each trading pair) and thousands of stakers. The farm cannot loop over all of them every block, because that would cost far too much gas. In this challenge you build the classic design that solves this, often called a "MasterChef" after the contract that made it popular.

## What you will build

A contract called `MultiPoolFarm`:

- The owner adds pools. Each pool accepts one BEP-20 token and has a weight called **allocation points**.
- Every block the farm releases `rewardPerBlock` reward tokens. They are split between the pools by weight, and inside each pool by stake size.
- Users `deposit`, `withdraw` and `harvest` (collect rewards).
- `emergencyWithdraw` always gives a user their stake back, without rewards.

The reward tokens are sent to the farm before it starts. The farm pays them out from its own balance.

## What you need to know

- **Staking**: depositing tokens in a contract to earn rewards. You can take them back.
- **LP token**: the BEP-20 receipt you get for adding liquidity to a DEX pool. This is what users stake.
- **`block.number`**: the height of the current block. Rewards here are counted per block.
- **Allocation points**: a pool's share of the rewards. A pool with 300 points earns three times as much as a pool with 100 points.
- **`accRewardPerShare`**: "how many reward tokens has ONE staked token earned since this pool started". It only ever grows.
- **`rewardDebt`**: the part of `amount * accRewardPerShare` a user is not owed, because it was already paid or was earned before they joined.
- **`PRECISION`**: Solidity has no decimals, so `accRewardPerShare` is stored multiplied by `1e12` and divided again when used.

## How the maths works

When a pool is brought up to date (`updatePool`):

```text
blocks  = block.number - pool.lastRewardBlock
reward  = blocks * rewardPerBlock * pool.allocPoint / totalAllocPoint
pool.accRewardPerShare += reward * PRECISION / pool.totalStaked
pool.lastRewardBlock    = block.number
```

What a user can collect:

```text
pending = user.amount * pool.accRewardPerShare / PRECISION - user.rewardDebt
```

After every change of `user.amount`, and after every payout:

```text
user.rewardDebt = user.amount * pool.accRewardPerShare / PRECISION
```

If nobody is staked in a pool, the rewards of those blocks are simply not handed out: only move `lastRewardBlock` forward.

## Your task

Open `src/MultiPoolFarm.sol` and replace every `TODO`. The structs, errors, events, constructor, the read functions `poolCount`, `getPool`, `getUser` and the two `_safeTransfer...` helpers are already written.

1. **`addPool(allocPoint, lpToken)`**: owner only (`NotOwner()`). Reject `address(0)` (`ZeroAddress()`) and a token that already has a pool (`DuplicatePool()`). Call `updateAllPools()`, then add the pool with `lastRewardBlock = block.number`, set `poolExists[lpToken]`, increase `totalAllocPoint` and return the new pool id. Pool ids start at 0.
2. **`setAllocPoint(pid, allocPoint)`**: owner only, `pid` must exist (`InvalidPool()`). Call `updateAllPools()`, then change the pool's weight and `totalAllocPoint`.
3. **`updatePool(pid)`** and **`updateAllPools()`**: the maths above. `updatePool` reverts with `InvalidPool()` for an unknown id.
4. **`pendingReward(pid, account)`**: a view function that returns what `account` could harvest right now, including blocks the pool has not been updated for yet. Reverts with `InvalidPool()` for an unknown id.
5. **`deposit(pid, amount)`**: `amount` must be above 0 (`ZeroAmount()`). Update the pool, pay the caller's pending reward, pull the LP tokens, increase `user.amount` and `pool.totalStaked`, reset `rewardDebt`.
6. **`withdraw(pid, amount)`**: `amount` must be above 0 (`ZeroAmount()`) and at most the caller's stake (`InsufficientStake()`). Update the pool, pay the pending reward, reduce the stake, reset `rewardDebt`, send the LP tokens back.
7. **`harvest(pid)`**: update the pool, pay the pending reward, reset `rewardDebt`, return the amount paid. Paying 0 is fine.
8. **`emergencyWithdraw(pid)`**: update the pool, set the caller's `amount` and `rewardDebt` to 0, reduce `totalStaked` and send the whole stake back. It must not send reward tokens.

## Example

`rewardPerBlock` is 10. One pool with 100 allocation points.

```text
block 100  ALICE deposit(0, 100)                 pool: 100 staked
block 110  ALICE pending = 10 blocks * 10 = 100
block 110  BOB   deposit(0, 300)                 pool: 400 staked
block 120  100 new reward tokens: ALICE 25, BOB 75
           ALICE pending = 125, BOB pending = 75
block 120  ALICE harvest(0) -> receives 125, pending is 0 again
```

Two pools, pool 0 with 100 points and pool 1 with 300 points: of every 10 reward tokens, pool 0 gets 2.5 and pool 1 gets 7.5, no matter how many tokens are staked in each.

## Rules

- Do not rename the contract, functions, struct fields, events or errors. The tests use these names.
- Never loop over users. Looping over pools in `updateAllPools` is fine.
- A user earns nothing for blocks before their deposit.
- `addPool` and `setAllocPoint` must not change the rewards of blocks that already passed.
- Track stakes with `pool.totalStaked`. Do not use the farm's token balance for the maths.
- `emergencyWithdraw` must work even when the farm holds no reward tokens at all.

## For coders

Signatures:

```solidity
constructor(address rewardToken_, uint256 rewardPerBlock_)

function addPool(uint256 allocPoint, address lpToken) external returns (uint256 pid)
function setAllocPoint(uint256 pid, uint256 allocPoint) external
function updatePool(uint256 pid) public
function updateAllPools() public
function pendingReward(uint256 pid, address account) external view returns (uint256)
function deposit(uint256 pid, uint256 amount) external
function withdraw(uint256 pid, uint256 amount) external
function harvest(uint256 pid) external returns (uint256 reward)
function emergencyWithdraw(uint256 pid) external

function poolCount() external view returns (uint256)
function getPool(uint256 pid) external view returns (PoolInfo memory)
function getUser(uint256 pid, address account) external view returns (UserInfo memory)
```

Edge cases:

- `totalAllocPoint` can be 0 (for example a single pool with 0 points). Do not divide by it; such a pool earns nothing.
- A pool with 0 allocation points still accepts deposits. It starts earning when the owner raises its weight.
- `pendingReward` must give the same number `harvest` would pay in the same block. Share the calculation between them.
- Update your storage before you call a token (checks, effects, interactions).
- If the farm does not hold enough reward tokens, `deposit`, `withdraw` and `harvest` revert with `TransferFailed()`. That is why `emergencyWithdraw` exists.
- The test runner does not capture logs, so events are not graded. Emit them anyway.

## How to work on it

1. Read `test/MultiPoolFarm.t.sol` to see how the farm is used. The tests move time with `vm.roll(blockNumber)`.
2. Write `addPool`, `updatePool` and `updateAllPools` first, then `deposit` and `pendingReward`. The first two public tests pass at that point.
3. Add `harvest`, `withdraw`, `setAllocPoint` and `emergencyWithdraw`.
4. Submit. Hidden tests check several pools, weight changes in the middle of farming, late joiners, top-ups and emergency exits.
