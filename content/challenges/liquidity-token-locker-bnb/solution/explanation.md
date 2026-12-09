# Solution: Liquidity Locker

## 1. Validate, then pull, then measure

```solidity
if (token == address(0)) revert ZeroAddress();
if (amount == 0) revert ZeroAmount();
if (unlockTime <= block.timestamp) revert UnlockTimeInPast();

uint256 balanceBefore = IBEP20(token).balanceOf(address(this));
_safeTransferFrom(token, msg.sender, address(this), amount);
uint256 received = IBEP20(token).balanceOf(address(this)) - balanceBefore;
if (received == 0) revert ZeroAmount();
```

The three input checks run before any external call, so a bad call costs little gas and changes
nothing.

The balance difference is the important part. Many BNB Chain tokens take a fee on every transfer.
If the locker stored the requested `amount` (say 1,000) while only 980 arrived, the later
`withdraw` would try to send 1,000. With a single lock that reverts forever, and the tokens are
stuck. With several locks of the same token it is worse: the withdrawal succeeds by spending 20
tokens that belong to somebody else's lock. Measuring what arrived makes each lock exactly backed.

## 2. Store the lock

```solidity
id = ++lockCount;
locks[id] = Lock({owner: msg.sender, token: token, amount: received, unlockTime: unlockTime, withdrawn: false});
```

Pre-incrementing gives ids that start at 1. Id 0 never exists, which lets "owner is the zero
address" mean "no such lock".

## 3. One helper for the shared checks

```solidity
function _ownedActiveLock(uint256 id) private view returns (Lock storage l) {
    l = locks[id];
    if (l.owner != msg.sender) revert NotLockOwner();
    if (l.withdrawn) revert AlreadyWithdrawn();
}
```

`extendLock`, `transferLockOwnership` and `withdraw` all need the same two checks. Keeping them in
one function means they cannot drift apart. Returning a `storage` pointer lets the caller update
the lock without a second lookup. An id that was never used has `owner == address(0)`, which never
equals `msg.sender`, so unknown ids fail with `NotLockOwner()`.

## 4. Locks only move forward

```solidity
if (newUnlockTime <= l.unlockTime) revert InvalidUnlockTime();
```

The whole value of a locker is that the date cannot come closer. Accepting an earlier (or equal)
time would let the owner set the unlock time to "now" and withdraw immediately.

## 5. Withdraw with checks, effects, interactions

```solidity
if (block.timestamp < l.unlockTime) revert StillLocked();
l.withdrawn = true;
_safeTransfer(l.token, l.owner, l.amount);
```

The flag is written before the token is called. The token is an arbitrary contract chosen by the
user; if it called back into `withdraw` during the transfer, the second call would already see
`withdrawn == true` and revert with `AlreadyWithdrawn()`.

## Pitfalls

- Storing `amount` instead of `received` breaks fee-on-transfer tokens.
- Using `<` instead of `<=` in `extendLock` allows a no-op "extension", and in `lock` allows a lock
  that is already expired.
- Checking `withdrawn` before ownership leaks nothing dangerous, but the tests expect a stranger to
  see `NotLockOwner()` first.
- Calling `IBEP20(token).transfer(...)` directly reverts on older tokens that return no value. The
  provided low-level helpers accept both styles.
