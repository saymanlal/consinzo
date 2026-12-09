# BNB Tip Jar That Remembers Who Tipped

Sending money on BNB Smart Chain costs very little, so even tiny tips make sense. In this challenge you build a tip jar that creators can share with fans. It accepts BNB, refuses empty tips and remembers how much each fan has given in total.

## What you will build

A contract called `TipJar`. Fans call `tip()` and send some BNB with it. The jar keeps the BNB and records the amount next to the fan's address.

## What you need to know

- **BNB**: the native coin of BNB Smart Chain.
- **Wei**: the smallest unit of BNB. 1 BNB is 1000000000000000000 wei.
- **Payable function**: a function that is allowed to receive BNB with the call.
- **`msg.value`**: how much BNB, in wei, was sent with the current call.
- **`msg.sender`**: the address that sent the current call.
- **Mapping**: a lookup table. `tipsOf[fan]` gives one number per address.
- **Revert**: cancel the call. All changes are undone and the BNB goes back.
- **Custom error**: a named error, like `NoTip()`.

## Your task

1. Open `src/TipJar.sol`.
2. In `tip()`, revert with `NoTip()` if `msg.value` is 0.
3. Add `msg.value` to `tipsOf[msg.sender]`.
4. Add `msg.value` to `totalTips`.
5. Make `jarBalance()` return how much BNB the contract holds.

## Example

| Action | tipsOf(Alice) | tipsOf(Bob) | totalTips | jarBalance() |
| --- | --- | --- | --- | --- |
| start | 0 | 0 | 0 | 0 |
| Alice tips 0.01 BNB | 0.01 | 0 | 0.01 | 0.01 |
| Alice tips 0.02 BNB | 0.03 | 0 | 0.03 | 0.03 |
| Bob tips 0.5 BNB | 0.03 | 0.5 | 0.53 | 0.53 |
| Bob tips 0 BNB | reverts `NoTip()` | | | |

## Rules

- A tip of 0 is refused with `NoTip()`.
- Tips from the same fan add up. They never replace each other.
- `jarBalance()` reports the BNB the contract really holds.
- Keep the error name, function names and public variables as they are.

## For coders

```solidity
error NoTip();
mapping(address => uint256) public tipsOf;
uint256 public totalTips;
function tip() external payable
function jarBalance() external view returns (uint256)
```

- `jarBalance()` should return `address(this).balance`.
- Do not add a `receive()` or `fallback()`. Plain transfers then fail, so every wei in the jar is recorded in the ledger.
- Withdrawals are out of scope for this challenge.
