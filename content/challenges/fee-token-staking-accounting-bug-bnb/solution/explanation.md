# Reference Solution Explanation

## Root cause

```solidity
if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
received = amount;
```

The starter assumes that `transferFrom(from, to, amount)` adds exactly `amount` to the receiver.
The BEP-20 standard does not promise that. A fee-on-transfer token takes its fee inside the
transfer, so the vault receives `amount - fee` while its books say `amount`.

The gap is a debt with nothing behind it. `unstake` pays it anyway, from the shared pile of tokens.
An attacker who stakes 1000 and unstakes 1000 takes 100 of someone else's tokens out of the vault
on every round (and pays the fee to the token). Repeating the round empties the vault, and honest
users can no longer withdraw.

## Fix

```solidity
uint256 balanceBefore = token.balanceOf(address(this));
if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
received = token.balanceOf(address(this)) - balanceBefore;
if (received == 0) revert ZeroAmount();

stakedOf[msg.sender] += received;
totalStaked += received;
```

The vault measures its own balance before and after the transfer and credits the difference. It
does not need to know the fee rate, whether the fee changes, or whether the token has a fee at all.
For an ordinary token the difference equals `amount`, so nothing changes for those users.

## Why this restores solvency

Every unit added to `totalStaked` is now matched by a unit that entered the vault. `unstake`
removes the same number from the books and from the balance. So
`token.balanceOf(vault) >= totalStaked` holds after every call, and every user can always withdraw
their full stake, in any order.

## Pitfalls

- **Hard-coding the fee** (`received = amount * 90 / 100`) breaks as soon as the fee changes, the
  caller is fee-exempt, or a different token is used.
- **Using only the balance after the transfer** counts tokens from earlier stakers as part of this
  deposit.
- **Updating one total but not the other** leaves `totalStaked` different from the sum of
  `stakedOf`, which is the same bug in a new place.
- **Rebasing tokens**, whose balances change without transfers, need share-based accounting. That
  is a different problem and outside this mission.
- The before/after pattern reads the balance around an external call. If the token could call back
  into the vault during the transfer, add a reentrancy guard as well.
