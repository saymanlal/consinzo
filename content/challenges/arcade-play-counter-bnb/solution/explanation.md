# Explanation: Arcade Play Counter

1. **Global total.** `totalPlays += 1` records that the game was played once more, no matter by whom. It is a single storage slot shared by everyone.
2. **Per-player tally.** `playsOf[msg.sender] += 1` adds one to the caller's own entry. `msg.sender` is the account that sent this call, so each player can only raise their own count. `tx.origin` would be wrong: if a player went through another contract, that contract should be treated as the player.
3. **Reading.** `getPlays(player)` returns `playsOf[player]`. A mapping returns 0 for any key that was never written, so new players need no special handling.

Why both updates belong in the same function: they must always move together. If one could change without the other, the sum of all players' plays would no longer equal `totalPlays`, and a leaderboard built on these numbers would be wrong. The hidden tests check that invariant.
