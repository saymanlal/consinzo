# Play-to-Earn Reward Claims with a Daily Cap

In a play-to-earn game, playing well earns you tokens you can keep or trade. Many such games run on BNB Smart Chain because transactions are cheap. The match itself runs on the game's own servers. Only the result goes on-chain: "Alice earned 30 points in match 7". Later Alice asks the contract to turn her points into reward tokens.

Two things go wrong quickly if this is built carelessly. If anyone can report results, players award themselves points. If rewards are unlimited, bots farm the game dry in a day. In this challenge you build the reward contract with both protections.

## What you will build

A contract called `PlayToEarnRewards`:

- The **owner** (the game studio) chooses which game servers may report scores and can ban cheaters.
- A **reporter** (a game server) credits points to a player for a match. Each result is accepted once.
- A **player** calls `claim()` to receive `rewardPerPoint` tokens for each point, up to `dailyPointCap` points per day. Points above the cap stay saved for the next day.

The reward tokens are sent to the contract in advance. It pays them out from its own balance.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain, the same as Ethereum's ERC-20.
- **`msg.sender`**: the address that called the function. All role checks compare against it.
- **Mapping**: a lookup table, for example from a player address to their points. Unknown keys read as 0 or `false`.
- **`bytes32`**: a 32-byte value. The game uses it as a match id.
- **`block.timestamp`**: the time of the current block in seconds since 1970.
- **Day number**: `block.timestamp / 1 days`. Integer division drops the remainder, so every second of the same UTC day gives the same number.
- **Replay**: sending the same valid message twice to be paid twice. The contract must remember what it has already accepted.
- **Custom error**: a named revert reason such as `DailyCapReached()`.

## Your task

Open `src/PlayToEarnRewards.sol` and replace every `TODO`. The errors, events, storage, constructor, `currentDay()` and `_safeTransfer` are already written.

1. **`setReporter(reporter, allowed)`**: owner only (`NotOwner()`). `reporter` must not be `address(0)` (`ZeroAddress()`). Store the flag in `isReporter`.
2. **`setBanned(player, banned)`**: owner only (`NotOwner()`). Store the flag in `isBanned`.
3. **`reportScore(player, matchId, points)`**
   - Caller must be a reporter (`NotReporter()`).
   - `player` must not be `address(0)` (`ZeroAddress()`).
   - `points` must be above 0 (`ZeroPoints()`).
   - The pair (`matchId`, `player`) must not have been reported before (`MatchAlreadyReported()`).
   - Mark the pair in `scoreReported` and add the points to `pendingPoints[player]`.
4. **`claimablePoints(player)`**: return the smaller of the player's pending points and what is left of today's cap. Return 0 for a banned player.
5. **`claim()`**
   - A banned caller reverts with `PlayerBanned()`.
   - A caller with no pending points reverts with `NothingToClaim()`.
   - A caller with points whose cap for today is used up reverts with `DailyCapReached()`.
   - Otherwise pay `claimablePoints(caller) * rewardPerPoint` tokens. Reduce `pendingPoints`, increase `pointsClaimedOnDay[caller][currentDay()]` and `totalRewardsPaid`, then send the tokens with `_safeTransfer`. Return the token amount.

## Example

`rewardPerPoint` is 2 tokens, `dailyPointCap` is 100 points.

```text
day 1000
reportScore(ALICE, match 1, 250)  by SERVER -> ALICE has 250 pending points
reportScore(ALICE, match 1, 250)  by SERVER -> reverts MatchAlreadyReported()
reportScore(ALICE, match 2, 999)  by ALICE  -> reverts NotReporter()
claimablePoints(ALICE)                      -> 100
claim()                           by ALICE  -> pays 200 tokens, 150 points left
claim()                           by ALICE  -> reverts DailyCapReached()

day 1001
claim()                           by ALICE  -> pays 200 tokens, 50 points left

day 1002
claim()                           by ALICE  -> pays 100 tokens, 0 points left
claim()                           by ALICE  -> reverts NothingToClaim()
```

## Rules

- Do not rename the contract, functions, state variables, events or errors. The tests use these names.
- The owner is not a reporter unless it adds itself with `setReporter`.
- The same match can be reported for several players, but only once per player.
- The cap counts per player and per day number. Several claims on one day share one cap.
- A claim larger than the remaining cap is not an error: pay the part that fits and keep the rest pending.
- Banning does not delete points. An unbanned player can claim again.
- Change your storage before you transfer tokens.

## For coders

Signatures:

```solidity
constructor(address rewardToken_, uint256 rewardPerPoint_, uint256 dailyPointCap_)

function setReporter(address reporter, bool allowed) external
function setBanned(address player, bool banned) external
function reportScore(address player, bytes32 matchId, uint256 points) external
function claimablePoints(address player) public view returns (uint256)
function claim() external returns (uint256 reward)
function currentDay() public view returns (uint256)

function isReporter(address) external view returns (bool)
function isBanned(address) external view returns (bool)
function pendingPoints(address) external view returns (uint256)
function scoreReported(bytes32 matchId, address player) external view returns (bool)
function pointsClaimedOnDay(address player, uint256 day) external view returns (uint256)
function totalRewardsPaid() external view returns (uint256)
```

Edge cases:

- Check order in `reportScore`: reporter, zero address, zero points, replay. A rejected report must not mark the match as used.
- Check order in `claim`: banned, nothing pending, cap reached.
- If the contract does not hold enough tokens, `claim` reverts with `TransferFailed()` and, because a revert undoes everything, the points stay claimable.
- The reward token is an external contract. If it calls back into `claim` during the transfer, the second call must already see the updated points and cap. Effects before interactions gives you that for free.
- The test runner does not capture logs, so events are not graded. Emit them anyway.

## How to work on it

1. Read `test/PlayToEarnRewards.t.sol`. The tests use `vm.prank(address)` to act as the server or a player and `vm.warp(timestamp)` to move to another day.
2. Implement `setReporter` and `reportScore`, then `claimablePoints`, then `claim`, then `setBanned`.
3. Run the public tests after each step, then submit. Hidden tests check the exact day boundary, several claims in one day, bans, reporter removal and a reward token that tries to re-enter `claim`.
