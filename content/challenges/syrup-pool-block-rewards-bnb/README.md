# Syrup Pool: Stake One Token, Earn Another per Block

On PancakeSwap, the biggest exchange on BNB Chain, a **syrup pool** lets you lock up one token and earn a different one. A project puts a budget of its own token into the pool. The pool hands that budget out a little at a time, every block, to the people who staked. The more you stake, the bigger your share.

In this challenge you build such a pool.

## What you will build

A contract called `SyrupPool`. The constructor and the token interface are already written. You write the reward accounting and the three user actions:

- `updatePool`, `pendingReward`, `_getMultiplier` and `_harvest`
- `deposit`, `withdraw` and `emergencyWithdraw`

## What you need to know

- **BEP-20**: the token standard on BNB Chain. The pool uses `transfer` and `transferFrom`.
- **Stake**: tokens a user has put into the pool. They can take them back at any time.
- **Staked token / reward token**: two different tokens. Users put in the first and earn the second.
- **Block**: BNB Chain adds a new block every few seconds. `block.number` is the current block's number.
- **Reward per block**: how many reward tokens the pool releases with each block, for all stakers together.
- **Start block / end block**: rewards flow only between these two blocks.
- **Harvest**: collecting the rewards you have earned so far.
- **Approve**: before a contract can pull tokens from your wallet with `transferFrom`, you must allow it with `approve`.

### How to pay everyone without a loop

A pool can have thousands of stakers. Updating each of them every block would cost too much gas. Instead, the pool keeps one running number:

```
accRewardPerShare = rewards earned so far by ONE staked token
```

Whenever someone interacts with the pool, it first adds the rewards of the blocks that have passed:

```
accRewardPerShare += blocks * rewardPerBlock * PRECISION / totalStaked
```

`PRECISION` is `1e12`. It keeps the fraction from being rounded away, and is divided out again later.

A user with `amount` staked would have earned `amount * accRewardPerShare / PRECISION` if they had been staked since the beginning. They were not, so each user also stores a **reward debt**: the part of that figure they must not be paid. It covers the time before they joined and the rewards they already collected.

```
pending = amount * accRewardPerShare / PRECISION - rewardDebt
```

Every time a user's stake changes, their pending rewards are paid and the debt is reset to `amount * accRewardPerShare / PRECISION`.

## Your task

1. `_getMultiplier(from, to)`: return the number of reward blocks between `from` and `to`. Blocks after `endBlock` do not count. Return 0 if nothing is left.
2. `updatePool()`:
   - do nothing if `block.number <= lastRewardBlock`;
   - if `totalStaked` is zero, only set `lastRewardBlock = block.number`;
   - otherwise add the rewards of the passed blocks to `accRewardPerShare` and set `lastRewardBlock = block.number`.
3. `pendingReward(account)`: return what the account could harvest right now. It is a `view` function, so repeat the calculation from `updatePool` in a local variable instead of storing it.
4. `_harvest(user)`: if the user has a stake and their pending amount is above zero, send it in reward tokens and emit `Harvest`.
5. `deposit(amount)`: update the pool, harvest, then pull `amount` staked tokens from the caller and add them to the caller's stake and to `totalStaked`. Reset the reward debt and emit `Deposit`. `deposit(0)` is allowed and only harvests.
6. `withdraw(amount)`: revert with `InsufficientStake()` if the caller staked less than `amount`. Update the pool, harvest, send `amount` staked tokens back, reset the reward debt and emit `Withdraw`. `withdraw(0)` only harvests.
7. `emergencyWithdraw()`: revert with `NothingStaked()` if the caller has no stake. Otherwise send the whole stake back, set the caller's amount and reward debt to zero and emit `EmergencyWithdraw`. No rewards are paid.

If a token call returns `false`, revert with `TransferFailed()`.

## Example

The pool releases 10 reward tokens per block from block 110 to block 210.

- Block 110: Alice stakes 100 tokens. She is alone, so she earns all 10 tokens of every block.
- Block 120: Alice has 100 pending. Bob stakes 300 tokens. The pool now holds 400, so Alice owns a quarter and Bob three quarters.
- Block 130: ten more blocks released 100 tokens. Alice earned 25 of them and has 125 pending. Bob has 75 pending. Bob gets nothing for blocks 110 to 120, because he was not there.
- Alice calls `deposit(0)`. She receives 125 reward tokens and her pending amount is 0 again.
- Block 300: the pool stopped paying at block 210. Staying longer earns nothing more.

## Rules

- Rewards are released only for blocks after `startBlock` up to and including `endBlock`.
- Rewards of a block are shared in proportion to the stakes at that time.
- A new staker never receives rewards from blocks before they joined.
- Blocks in which nobody is staked are not paid out later.
- The staked tokens held by the pool always equal `totalStaked`.
- The pool never pays out more than `rewardPerBlock` times the number of reward blocks.
- `emergencyWithdraw` gives up all pending rewards.
- Use the custom errors already declared. Do not change the constructor.

## For coders

```solidity
uint256 public constant PRECISION = 1e12;

function userInfo(address) external view returns (uint256 amount, uint256 rewardDebt);
function pendingReward(address account) external view returns (uint256);
function updatePool() public;
function deposit(uint256 amount) external;
function withdraw(uint256 amount) external;
function emergencyWithdraw() external;
```

- `lastRewardBlock` starts at `startBlock`, so `block.number <= lastRewardBlock` already covers "the pool has not started".
- `_getMultiplier`: cap `to` at `endBlock`, then return `to - from`, or 0 when `from >= to`.
- Keep the order in `deposit` and `withdraw`: update the pool, pay pending rewards with the old stake, change the stake, reset `rewardDebt` with the new stake.
- Check `amount > user.amount` in `withdraw` before anything else.
- The owner funds the pool by sending reward tokens to it. The tests do this for you with `rewardPerBlock * (endBlock - startBlock)` tokens.
- Integer division rounds down, so a tiny amount of reward dust can stay in the pool. That is expected.

## How to work on it

Edit `src/SyrupPool.sol` and follow the numbered TODO comments. The tests in `test/SyrupPool.t.sol` include a small mock token and move the chain forward with `vm.roll(blockNumber)`. A good order is `_getMultiplier`, `updatePool`, `pendingReward`, `_harvest`, `deposit`, `withdraw`, and last `emergencyWithdraw`.
