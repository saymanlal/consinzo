# Explanation

1. **Data shape.** `isFollowing[follower][account]` answers one yes/no question per pair of wallets. `followerCount[account]` is a summary that must always equal the number of `true` entries pointing at `account`.
2. **The follower is always `msg.sender`.** Neither function takes a follower argument, so nobody can follow or unfollow on someone else's behalf.
3. **`follow` checks first.** If the flag is already `true`, the function returns early. Without this check, pressing follow twice would add two to the count and the summary would drift from the real data.
4. **`unfollow` checks first.** If the flag is already `false`, the function returns early. Without it, the count would drop for a follow that never existed, and on a count of 0 Solidity 0.8 would revert on underflow.
5. **Idempotent actions.** Because both functions only act when the flag actually flips, apps can safely retry a transaction without corrupting counts.
