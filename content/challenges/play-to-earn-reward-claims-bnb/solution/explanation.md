# Solution: Play-to-Earn Reward Claims

## 1. Roles

```solidity
function setReporter(address reporter, bool allowed) external {
    if (msg.sender != owner) revert NotOwner();
    if (reporter == address(0)) revert ZeroAddress();
    isReporter[reporter] = allowed;
}
```

There are three kinds of caller and each function starts by checking for its kind. The owner is
deliberately not a reporter: the key that configures the game (often a multisig) should not be the
hot key sitting on a game server. If a server key leaks, the owner switches it off with
`setReporter(server, false)`.

## 2. Reporting a score once

```solidity
if (!isReporter[msg.sender]) revert NotReporter();
if (player == address(0)) revert ZeroAddress();
if (points == 0) revert ZeroPoints();
if (scoreReported[matchId][player]) revert MatchAlreadyReported();

scoreReported[matchId][player] = true;
pendingPoints[player] += points;
```

The replay key is the pair (`matchId`, `player`). Using only the match id would allow one player
per match. Using nothing would let a retrying server (or an attacker who captured the server's
transaction data and controls a reporter key) credit the same result again and again. The flag is
stored in a mapping shared by all reporters, so a result recorded by one server cannot be replayed
through another.

All input checks come before the flag is written, so a rejected report leaves the match id free.

## 3. The daily cap without a reset

```solidity
function claimablePoints(address player) public view returns (uint256) {
    if (isBanned[player]) return 0;
    uint256 used = pointsClaimedOnDay[player][currentDay()];
    uint256 left = dailyPointCap > used ? dailyPointCap - used : 0;
    uint256 pending = pendingPoints[player];
    return pending < left ? pending : left;
}
```

`currentDay()` is `block.timestamp / 1 days`. The counter is keyed by that number, so when the day
changes the contract reads a fresh slot that is still 0. No timestamp of the "last claim" is
stored and nothing has to be reset. This also makes the window a fixed calendar day (UTC), not
"24 hours after your last claim", which would let the limit drift.

## 4. Claim: checks, effects, interaction

```solidity
if (isBanned[msg.sender]) revert PlayerBanned();
if (pendingPoints[msg.sender] == 0) revert NothingToClaim();

uint256 points = claimablePoints(msg.sender);
if (points == 0) revert DailyCapReached();

reward = points * rewardPerPoint;
pendingPoints[msg.sender] -= points;
pointsClaimedOnDay[msg.sender][currentDay()] += points;
totalRewardsPaid += reward;

_safeTransfer(rewardToken, msg.sender, reward);
```

After the first two checks the player is not banned and has points, so `points == 0` can only mean
the cap is used up. That gives each failure its own clear error.

The three storage updates happen before the token is called. If the token (or a hook inside it)
called `claim` again during the transfer, the inner call would see the reduced points and the
filled cap. With the transfer first, the inner call would be paid from the same points a second
time and the cap would be bypassed.

If the transfer fails, the whole transaction reverts and the storage updates are undone, so the
player keeps their points and their cap for a later try.

## Pitfalls

- `if (pending > left) revert DailyCapReached();` blocks a player with 250 points forever. Pay the
  part that fits.
- Storing the cap usage in tokens while the cap is in points (or the other way round).
- Checking the ban only in `claimablePoints`. `claim` must revert with `PlayerBanned()`, otherwise
  a banned player gets a confusing `DailyCapReached()`.
- Letting `reportScore` accept `points == 0`: it would burn the match id without crediting anything.
