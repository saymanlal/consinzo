# Explanation: Daily Check-In

1. **Compute the new streak once.** `uint256 newStreak = streakOf[msg.sender] + 1;` reads the caller's current streak and adds one. Keeping it in a local variable avoids a second storage read when emitting.
2. **Store it under the caller.** `streakOf[msg.sender] = newStreak;` uses `msg.sender`, so each user only ever changes their own streak.
3. **Remember when.** `lastCheckIn[msg.sender] = block.timestamp;` stores the block time. A later version could use it to allow only one check-in per day or to reset broken streaks.
4. **Announce it.** `emit CheckedIn(msg.sender, newStreak, block.timestamp);` happens after the state update, so the event reports the new streak. `user` is `indexed`, so apps can filter the log for one address cheaply.

Why store and emit both: contracts cannot read logs. Anything the contract needs later must live in storage. Events exist for the outside world: wallets, dashboards and reward bots that react to check-ins without scanning storage.

Note on grading: the in-process test runner cannot read emitted logs, so the tests check the event's exact signature and every stored value. The `emit` line is still part of the expected solution.
