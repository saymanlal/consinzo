# Daily Check-In That Emits an Event

Many apps on BNB Smart Chain reward people for showing up every day. Because fees are low, a daily check-in can be a real blockchain transaction. In this challenge you build that check-in. It counts each user's streak, remembers when they last checked in and sends out an announcement that apps can listen for.

## What you will build

A contract called `DailyCheckIn`. Each time a user calls `checkIn()`, their streak goes up by one, the current time is saved, and a `CheckedIn` event is sent out.

## What you need to know

- **Event**: a message a contract writes to the blockchain log. Apps and wallets listen for it. Contracts cannot read it back.
- **Emit**: send out an event, with `emit EventName(...)`.
- **Indexed parameter**: an event field that apps can filter by. Here apps can ask "show me only this user's check-ins".
- **`block.timestamp`**: the time of the current block, in seconds since 1 January 1970.
- **`msg.sender`**: the address that sent the current call.
- **Mapping**: a lookup table. `streakOf[user]` gives one number per address.
- **Streak**: how many times this user has checked in.

## Your task

1. Open `src/DailyCheckIn.sol`. The event and the mappings are already declared.
2. In `checkIn()`, add 1 to `streakOf[msg.sender]`.
3. Save `block.timestamp` in `lastCheckIn[msg.sender]`.
4. Emit `CheckedIn` with the caller, the new streak and the current timestamp.

## Example

| Time (block.timestamp) | Action | streakOf(Alice) | lastCheckIn(Alice) | Event emitted |
| --- | --- | --- | --- | --- |
| 1700000000 | Alice calls `checkIn()` | 1 | 1700000000 | `CheckedIn(Alice, 1, 1700000000)` |
| 1700086400 | Alice calls `checkIn()` | 2 | 1700086400 | `CheckedIn(Alice, 2, 1700086400)` |
| 1700086400 | Bob calls `checkIn()` | Alice still 2 | Alice unchanged | `CheckedIn(Bob, 1, 1700086400)` |

## Rules

- Each call adds exactly 1 to the caller's streak.
- One user's check-in never changes another user's data.
- The event carries the new streak, not the old one.
- Keep the event, the mappings and the function names as they are.

## For coders

```solidity
event CheckedIn(address indexed user, uint256 streak, uint256 timestamp);
mapping(address => uint256) public streakOf;
mapping(address => uint256) public lastCheckIn;
function checkIn() external
```

- Emit after updating storage: `emit CheckedIn(msg.sender, streakOf[msg.sender], block.timestamp);`.
- This challenge does not reset streaks or enforce one check-in per day. Two calls in the same block both count.
- The test runner cannot inspect emitted logs. The tests check the event signature and all stored values. Reviewers still expect the `emit`, and real apps depend on it.
