# Liquidity Locker: Lock Pool Tokens Until a Date

When a project launches a token on BNB Smart Chain, it puts the token and some BNB into a trading pool on a DEX such as PancakeSwap. In return it receives **LP tokens**, a receipt that can be handed back to the pool to take the liquidity out again. If the team keeps those LP tokens in a normal wallet, it can pull all the liquidity out at any moment and leave buyers with a token nobody can sell. This is called a rug pull.

A **liquidity locker** is the usual answer. The team sends its LP tokens to a contract that refuses to give them back before a chosen date. Anyone can read the lock on-chain and see that the liquidity is safe until then. In this challenge you build that locker.

## What you will build

A contract called `LiquidityLocker` that can hold many independent locks. Each lock belongs to one owner and holds one BEP-20 token.

- `lock` pulls tokens into the contract and records a new lock.
- `extendLock` pushes the unlock date further into the future.
- `transferLockOwnership` hands the lock to another wallet.
- `withdraw` returns the tokens to the owner once the date has passed.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain, identical to Ethereum's ERC-20. LP tokens are BEP-20 tokens.
- **approve + transferFrom**: a contract cannot take your tokens by itself. You first call `approve(locker, amount)` on the token, then the locker calls `transferFrom(you, locker, amount)`.
- **`block.timestamp`**: the time of the current block, in seconds since 1970. Locks compare against it.
- **Fee-on-transfer token**: a token that keeps or burns a small part of every transfer. If you send 1,000 and the token takes 2%, only 980 arrive.
- **Custom error**: a named revert reason such as `StillLocked()`.
- **Struct**: a group of fields stored together. Here every lock is one `Lock` struct.

## Your task

Open `src/LiquidityLocker.sol` and replace every `TODO`. The struct, the errors, the events, `getLock` and the two `_safeTransfer...` helpers are already written for you.

1. **`lock(token, amount, unlockTime)`**
   - Revert with `ZeroAddress()` if `token` is `address(0)`.
   - Revert with `ZeroAmount()` if `amount` is 0.
   - Revert with `UnlockTimeInPast()` if `unlockTime <= block.timestamp`.
   - Pull the tokens from the caller with `_safeTransferFrom`.
   - Record the amount that **actually arrived**: read the locker's token balance before and after the pull and store the difference. Revert with `ZeroAmount()` if nothing arrived.
   - Increase `lockCount`, store the lock under that new id (the first lock has id 1), emit `Locked` and return the id.
2. **`extendLock(id, newUnlockTime)`**
   - Only the lock owner may call it (`NotLockOwner()`).
   - A lock that was already withdrawn cannot be changed (`AlreadyWithdrawn()`).
   - The new time must be strictly later than the current one (`InvalidUnlockTime()`).
3. **`transferLockOwnership(id, newOwner)`**
   - `newOwner` must not be `address(0)` (`ZeroAddress()`).
   - Only the lock owner, and only while the lock is not withdrawn.
4. **`withdraw(id)`**
   - Only the lock owner (`NotLockOwner()`), only once (`AlreadyWithdrawn()`).
   - Revert with `StillLocked()` while `block.timestamp < unlockTime`.
   - Mark the lock as withdrawn first, then send the full recorded amount to the owner with `_safeTransfer`.

## Example

```text
time = day 0
ALICE approves the locker for 400 LP
lock(LP, 400, day 30)            by ALICE -> id 1, locker holds 400 LP
withdraw(1)                      by ALICE -> reverts StillLocked()
extendLock(1, day 20)            by ALICE -> reverts InvalidUnlockTime()
extendLock(1, day 60)            by ALICE -> unlock time is now day 60
transferLockOwnership(1, BOB)    by ALICE -> BOB owns lock 1

time = day 60
withdraw(1)                      by ALICE -> reverts NotLockOwner()
withdraw(1)                      by BOB   -> BOB receives 400 LP
withdraw(1)                      by BOB   -> reverts AlreadyWithdrawn()
```

Fee token example: a token burns 2% of every transfer. `lock(token, 1000, ...)` must record `980`, because that is what the locker really holds. On withdraw the locker sends 980 and the owner receives 960.4 (the token takes its fee again).

## Rules

- Do not rename the contract, functions, struct fields, events or errors. The tests use these names.
- Lock ids start at 1 and go up by 1 for every new lock.
- A lock can never be shortened. Only a strictly later unlock time is accepted.
- One lock must never be able to spend tokens that belong to another lock.
- Use the provided `_safeTransfer` and `_safeTransferFrom` helpers. They work with tokens that return `true` and with older tokens that return nothing.

## For coders

Signatures:

```solidity
struct Lock { address owner; address token; uint256 amount; uint256 unlockTime; bool withdrawn; }

function lockCount() external view returns (uint256)
function getLock(uint256 id) external view returns (Lock memory)
function lock(address token, uint256 amount, uint256 unlockTime) external returns (uint256 id)
function extendLock(uint256 id, uint256 newUnlockTime) external
function transferLockOwnership(uint256 id, address newOwner) external
function withdraw(uint256 id) external

error ZeroAddress();
error ZeroAmount();
error UnlockTimeInPast();
error InvalidUnlockTime();
error NotLockOwner();
error StillLocked();
error AlreadyWithdrawn();
error TransferFailed();
```

Edge cases:

- A lock id that was never created has `owner == address(0)`, so every call on it reverts with `NotLockOwner()`.
- Check ownership before the withdrawn flag: a stranger always gets `NotLockOwner()`, the owner of a finished lock gets `AlreadyWithdrawn()`.
- `unlockTime == block.timestamp` is rejected by `lock`, but `withdraw` is allowed exactly at `unlockTime`.
- Write `withdrawn = true` before the token transfer (checks, effects, interactions). A malicious token could call back into `withdraw` during the transfer.
- The test runner does not capture logs, so events are not graded automatically. Emit them anyway: explorers such as BscScan depend on them.

## How to work on it

1. Read the public tests in `test/LiquidityLocker.t.sol`. They show how the contract is called.
2. Implement one function at a time, starting with `lock`, and run the tests after each one.
3. When the public tests pass, submit. Hidden tests then check extra cases such as fee-on-transfer tokens, tokens without a return value and several locks living side by side.
