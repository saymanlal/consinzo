# Arcade Play Counter

Fees on BNB Smart Chain are tiny, so small games can record every single play on the blockchain. In this challenge you build the scoreboard part of such a game. It counts how many times the game was played in total, and how many times each player played.

## What you will build

A contract called `ArcadeCounter`. Calling `play()` records one play. Anyone can then look up the total number of plays and the number of plays of any player.

## What you need to know

- **Transaction**: a request sent to the blockchain that can change data. Each `play()` is one transaction.
- **Address**: the ID of an account, like `0xB0B...`.
- **`msg.sender`**: the address that sent the current call. Here, that is the player.
- **`uint256`**: a whole number that cannot be negative. It starts at 0.
- **Mapping**: a lookup table. `playsOf[player]` gives one number per address.
- **View function**: a function that only reads data and never changes it.

## Your task

1. Open `src/ArcadeCounter.sol`.
2. In `play()`, add 1 to `totalPlays`.
3. In `play()`, also add 1 to `playsOf[msg.sender]`.
4. Make `getPlays(player)` return `playsOf[player]`.

## Example

| Action | totalPlays | getPlays(Alice) | getPlays(Bob) |
| --- | --- | --- | --- |
| start | 0 | 0 | 0 |
| Alice calls `play()` | 1 | 1 | 0 |
| Alice calls `play()` | 2 | 2 | 0 |
| Bob calls `play()` | 3 | 2 | 1 |

## Rules

- Each `play()` adds exactly 1 to the total and 1 to the caller's tally.
- One player's plays never change another player's tally.
- `getPlays` does not change anything.
- Keep the function names and the public variables as they are.

## For coders

```solidity
uint256 public totalPlays;
mapping(address => uint256) public playsOf;
function play() external
function getPlays(address player) external view returns (uint256)
```

- Identify the player with `msg.sender`, never `tx.origin`.
- An address that never played returns 0. Unwritten mapping entries read as 0.
- Overflow is impossible in practice. Solidity 0.8 checked math is fine; no `unchecked` needed.
