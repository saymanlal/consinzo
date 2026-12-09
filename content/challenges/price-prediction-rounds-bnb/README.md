# Up-or-Down Price Prediction Rounds

Prediction games are some of the busiest apps on BNB Chain. The idea is simple: will the price of BNB be higher or lower a few minutes from now? Players who think "higher" bet on **Bull**. Players who think "lower" bet on **Bear**. When the round ends, the side that was right shares all the BNB that was bet, minus a small fee for the project.

In this challenge you build the contract that runs those rounds.

## What you will build

A contract called `PricePrediction`. The constructor, `startRound`, `betBull`, `betBear` and `claimTreasury` are already written. You write the three functions that hold the game logic:

- `_bet`: record a player's bet
- `closeRound`: settle a round
- `claim`: pay a player

## What you need to know

- **Round (epoch)**: one game. Rounds are numbered 1, 2, 3 and so on.
- **Lock price**: the price when the round starts. It is the line players bet against.
- **Close price**: the price when the round ends.
- **Lock timestamp**: the moment betting stops. It is the start time plus `intervalSeconds`.
- **Operator**: a trusted address that starts rounds and reports prices.
- **Owner**: the address that deployed the contract. It collects the treasury fee.
- **Basis points (bps)**: hundredths of a percent. 300 bps = 3%.
- **Buffer**: one hour of grace after the lock. If the operator has not closed the round by then, the round is abandoned and everyone can take their stake back.
- **Pull payment**: the contract does not send prizes by itself. Each winner calls `claim` to collect.

## The life of a round

1. **Open**: the operator calls `startRound(lockPrice)`. Players can bet until the lock timestamp.
2. **Locked**: from the lock timestamp on, no more bets.
3. **Closed**: the operator calls `closeRound(epoch, closePrice)` between the lock timestamp and one hour after it.
4. **Abandoned**: if more than one hour passes after the lock and the round is still not closed, bettors claim a refund.

## Your task

### `_bet(epoch, position)`

1. Revert with `RoundNotStarted()` if the round does not exist.
2. Revert with `RoundLocked()` if `block.timestamp >= lockTimestamp`.
3. Revert with `BetTooSmall()` if `msg.value` is zero or below `minBet`.
4. Revert with `AlreadyBet()` if the caller already bet in this round. One bet per player per round.
5. Store the position and the amount in `ledger[epoch][msg.sender]`, add the amount to `bullAmount` or `bearAmount`, and emit `BetPlaced`.

### `closeRound(epoch, closePrice)` (operator only)

1. Revert with `RoundNotStarted()`, `RoundAlreadyClosed()`, `TooEarly()` (before the lock timestamp) or `BufferPassed()` (more than `BUFFER` after it).
2. Mark the round closed and store the close price.
3. **Tie** (`closePrice == lockPrice`): nothing else to compute. No fee is taken.
4. **Bull wins** if `closePrice > lockPrice`, **Bear wins** if it is lower.
   - If nobody bet on the winning side, add the whole pool to `treasuryAmount`.
   - Otherwise `fee = total * treasuryFeeBps / 10,000`. Store the winning side's total in `rewardBaseAmount` and `total - fee` in `rewardAmount`, and add the fee to `treasuryAmount`.
5. Emit `RoundClosed`.

### `claim(epoch)`

1. Revert with `NoBet()` if the caller has no bet in that round, and `AlreadyClaimed()` if it was already paid.
2. Work out the payout:
   - closed and tied: the caller's own stake;
   - closed with a winning side: revert with `NotWinner()` if the caller picked the other side, otherwise `stake * rewardAmount / rewardBaseAmount`;
   - not closed: revert with `NotClaimable()` unless `block.timestamp > lockTimestamp + BUFFER`, then the caller's own stake.
3. Mark the bet as claimed, then send the BNB. Revert with `TransferFailed()` if the send fails. Emit `Claimed`.

## Example

The fee is 3%. The round starts with a lock price of 600.

- Alice bets 1 BNB on Bull. Bob bets 3 BNB on Bull. Carol bets 4 BNB on Bear. The pool holds 8 BNB.
- The round closes at 601. Bull wins.
- The fee is 3% of 8 = 0.24 BNB. That leaves 7.76 BNB for the winners.
- Alice staked 1 of the 4 winning BNB, so she claims 7.76 x 1 / 4 = 1.94 BNB. Bob claims 5.82 BNB.
- Carol calls `claim` and gets `NotWinner()`.
- If the round had closed at exactly 600, Alice, Bob and Carol would each claim their own stake back and no fee would be taken.

## Rules

- One bet per player per round. A bet cannot be changed or cancelled.
- No bets at or after the lock timestamp.
- The operator can close a round from the lock timestamp up to and including `lockTimestamp + BUFFER`.
- A bet can be claimed only once.
- The contract must never pay out more than it holds. Division rounds down, and the few wei left over stay in the contract.
- Use the custom errors already declared. Do not change the constructor, `startRound`, `betBull`, `betBear` or `claimTreasury`.

## For coders

```solidity
enum Position { None, Bull, Bear }

function startRound(int256 lockPrice) external returns (uint256 epoch); // operator, given
function betBull(uint256 epoch) external payable;                       // given, calls _bet
function betBear(uint256 epoch) external payable;                       // given, calls _bet
function closeRound(uint256 epoch, int256 closePrice) external;         // operator
function claim(uint256 epoch) external;
function claimTreasury() external;                                      // owner, given

function rounds(uint256 epoch) external view returns (
    uint256 startTimestamp, uint256 lockTimestamp, int256 lockPrice, int256 closePrice,
    uint256 bullAmount, uint256 bearAmount, uint256 rewardBaseAmount, uint256 rewardAmount, bool closed
);
function ledger(uint256 epoch, address player) external view returns (Position position, uint256 amount, bool claimed);
```

- Prices are `int256`, like the answers of real price feeds. They can be negative, so compare them as signed numbers.
- A round exists when its `startTimestamp` is not zero.
- A player has a bet when `ledger[epoch][player].amount` is not zero.
- Multiply before dividing: `(stake * rewardAmount) / rewardBaseAmount`.
- Follow checks-effects-interactions in `claim`: update `claimed` before the external call.

## How to work on it

Edit `src/PricePrediction.sol` and follow the numbered TODO comments. The public tests in `test/PricePrediction.t.sol` walk through a winning round, a tie and the main error cases. Write `_bet` first, then `closeRound`, then `claim`.
