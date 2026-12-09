# Two-Player Game Wager Held in Escrow

Two friends want to bet on a game of chess. Neither trusts the other to pay up, so they put their money into a smart contract instead. The contract holds both bets. A referee they both agreed on says who won, and the contract pays the winner automatically. If the referee disappears, the players can take their own money back after one day. You will write that contract for BNB Smart Chain.

## What you will build

A contract called `WagerEscrow`. One player opens a match and sends a stake in BNB. The named opponent joins by sending the same amount. The referee then picks a winner, who receives both stakes. The creator can cancel before anyone joins. If the referee says nothing for a day after the join, both players get their own stake back.

## What you need to know

- **Smart contract**: a program that lives on a blockchain and runs exactly as written.
- **BNB**: the native coin of BNB Smart Chain, used here as the bet.
- **Escrow**: a neutral place that holds money until a condition is met.
- **Stake**: the amount of BNB each player puts in.
- **Payable function**: a function that can receive BNB along with the call. The amount sent is `msg.value`.
- **`msg.sender`**: the address that called the function.
- **`block.timestamp`**: the current time on the chain, in seconds.
- **Revert**: cancel the call and undo every change it made.

## Your task

1. Open `src/WagerEscrow.sol`. `createMatch` is already written for you.
2. Finish `joinMatch` so only the named opponent can join, and only with the exact same stake.
3. Finish `declareWinner` so only the referee can call it and the winner must be one of the two players. The winner gets both stakes.
4. Finish `cancelMatch` so the creator can get their stake back, but only before anyone has joined.
5. Finish `claimTimeout` so that, once one day has passed since the join, each player gets their own stake back.
6. Make sure no match can ever be paid, cancelled or refunded twice.

## Example

- Alice calls `createMatch(bob, referee)` and sends 1 BNB. She gets match id `1`.
- Bob calls `joinMatch(1)` and sends 1 BNB. The contract now holds 2 BNB.
- The referee calls `declareWinner(1, bob)`. Bob receives 2 BNB.
- If the referee had stayed silent, anyone could call `claimTimeout(1)` a day later. Alice and Bob would each get 1 BNB back.

## Rules

- A match moves forward only: Open, then Joined, then Settled or Refunded. An Open match can also become Cancelled.
- Once a match is Settled, Cancelled or Refunded, every action on it must revert.
- Only the referee picks the winner. The referee cannot pick themselves or a stranger.
- The contract must never pay out more BNB than the match holds.

## For coders

```solidity
uint256 public constant TIMEOUT = 1 days;
function createMatch(address opponent, address referee) external payable returns (uint256 id); // provided, ids start at 1
function joinMatch(uint256 id) external payable;
function declareWinner(uint256 id, address winner) external;
function cancelMatch(uint256 id) external;
function claimTimeout(uint256 id) external;
function getMatch(uint256 id) external view returns (Match memory);
```

Custom errors the tests expect:

| Situation | Error |
| --- | --- |
| Match is not in the status this action needs | `WrongStatus()` |
| Someone other than the named opponent joins | `NotOpponent()` |
| Join `msg.value` differs from the creator's stake | `WrongStake()` |
| Someone other than the referee declares | `NotReferee()` |
| Winner is neither creator nor opponent | `NotPlayer()` |
| Someone other than the creator cancels | `NotCreator()` |
| `block.timestamp < joinedAt + TIMEOUT` on `claimTimeout` | `TooEarly()` |

Edge cases:

- Check status first, then the caller, then the amounts.
- `claimTimeout` may be called by anyone, because the money only goes to the two players.
- Store `joinedAt = block.timestamp` on join. The refund opens at exactly `joinedAt + TIMEOUT`.
- Set the new status before any BNB transfer (checks, effects, interactions). Use the provided `_send` helper.
