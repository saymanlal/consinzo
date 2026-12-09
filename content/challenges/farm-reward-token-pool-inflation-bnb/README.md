# Fix a Farm Whose Reward Tokens Inflate the Staking Pool

`SyrupFarm` is a yield farm on BNB Smart Chain. Users stake the project's BEP-20 token and earn more of the same token over time. The owner pays for the rewards by sending tokens to the farm with `fund`.

The farm has an accounting bug. It cannot tell the users' stakes apart from the reward tokens, because both are the same token sitting at the same address. Your job is to fix that.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It is the same as Ethereum's ERC-20.
- **Staking**: locking tokens in a contract to earn rewards. Your stake is still yours and you can withdraw it.
- **Farm (MasterChef style)**: a contract that hands out a fixed number of reward tokens per second, shared between stakers in proportion to their stake.
- **`rewardPerSecond`**: how many reward tokens the farm hands out each second, in total.
- **`accRewardPerShare`**: a running total of the rewards one staked token has earned since the farm started. It is multiplied by `PRECISION` (1e18) so that small values are not lost to integer division.
- **`rewardDebt`**: the part of `amount * accRewardPerShare` a user is not owed, because it was already paid or was earned before the user joined.
- **Pending reward**: `user.amount * accRewardPerShare / PRECISION - user.rewardDebt`.
- **Reward reserve**: reward tokens the owner has funded that are not yet assigned to stakers.
- **Solvent**: able to pay everything you owe.

## The bug

The farm needs the total stake to share out rewards. The starter gets it like this:

```solidity
function totalStaked() public view returns (uint256) {
    return token.balanceOf(address(this));
}
```

That balance contains three things: the users' stakes, the reward tokens from `fund`, and any tokens a stranger sends to the farm address. Only the first is stake.

Problem 1, diluted rewards:

```text
owner funds 10000 reward tokens, Alice stakes 100, 100 seconds pass at 1 token per second
  Alice should earn      100
  the farm divides by    10100 (balance) instead of 100 (stake)
  Alice earns            100 * 100 / 10100 = 0.99
```

Anyone can make this worse by sending tokens to the farm directly. The pool looks bigger and every staker earns less.

Problem 2, rewards paid from deposits: the farm never checks that the reserve can pay the rewards it promises. `rewardReserve` goes up in `fund` and never goes down. When the funded tokens are not enough, the farm keeps paying "rewards" from the only tokens left, which are other users' stakes. The users who leave last cannot withdraw.

## Your task

Patch `src/SyrupFarm.sol`.

1. Make `totalStaked` the sum of the users' stakes and nothing else. It goes up in `deposit`, goes down in `withdraw`, and is not affected by `fund` or by tokens sent directly to the farm.
2. Never hand out more rewards than `rewardReserve` holds. If 100 seconds pass at 1 token per second and the reserve holds 50, stakers get 50.
3. Reduce `rewardReserve` by the rewards that are handed out to stakers.
4. Make sure `pendingReward` shows the same number that `harvest` would pay.

The two `TODO: VULNERABLE` comments in the starter mark where to look.

## Example

Rate: 1 token per second. Alice and Bob start with 1000 tokens each.

```text
fund(10000)       by OWNER  -> rewardReserve = 10000, totalStaked = 0
deposit(100)      by ALICE  -> totalStaked = 100
deposit(300)      by BOB    -> totalStaked = 400
... 100 seconds pass ...
pendingReward(ALICE)        -> 25
pendingReward(BOB)          -> 75
harvest()         by ALICE  -> Alice receives 25, rewardReserve = 9900
```

When the reserve is too small:

```text
fund(50)          by OWNER  -> rewardReserve = 50
deposit(200)      by ALICE
... 100 seconds pass ...
pendingReward(ALICE)        -> 50, not 100
harvest()         by ALICE  -> Alice receives 50, rewardReserve = 0
... 100 more seconds pass ...
pendingReward(ALICE)        -> 0
```

## Rules

- Do not rename the contract, functions, events or errors. `totalStaked()` and `rewardReserve()` must stay readable from outside with the same names.
- After every call, the farm must hold at least `totalStaked + rewardReserve` tokens.
- Every staker must always be able to withdraw their full stake.
- Time that passes while nobody is staked spends nothing from the reserve.
- Time that passes while the reserve is empty is not paid later. A new `fund` starts paying from that moment on.
- Keep the existing checks: `ZeroAmount()`, `InsufficientStake(staked, requested)`, `NotOwner()`, `TransferFailed()`.

## How to work on it

1. Read the starter from top to bottom. Follow one deposit and one harvest by hand with the numbers from the example.
2. Read the public tests in `test/SyrupFarm.t.sol`. They are read-only and use a small mock token.
3. Fix `totalStaked` first and run the tests. Then deal with the reserve.
4. Submit. The hidden suite performs the attacks: a direct donation that tries to dilute rewards, and a contract that joins an underfunded farm and tries to leave with other users' deposits.

## For coders

Interface (unchanged):

```solidity
constructor(IBEP20 token_, uint256 rewardPerSecond_)
function fund(uint256 amount) external;                 // owner only
function deposit(uint256 amount) external;              // also pays pending rewards
function withdraw(uint256 amount) external;             // pays stake + pending rewards
function harvest() external;
function updatePool() public;
function pendingReward(address account) external view returns (uint256);
function totalStaked() external view returns (uint256);
function rewardReserve() external view returns (uint256);
function userInfo(address) external view returns (uint256 amount, uint256 rewardDebt);
```

Edge cases:

- `accRewardPerShare` rounds down, so a few wei of dust can stay in the farm. That is fine. The farm must never owe more than it holds.
- `lastRewardTime` moves forward on every `updatePool`, also when no rewards were handed out.
- The staked token is assumed to be a plain BEP-20 without transfer fees.
