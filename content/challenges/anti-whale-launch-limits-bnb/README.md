# Anti-Whale Launch Limits for a BEP-20 Token

When a new token starts trading on BNB Smart Chain, bots and large buyers ("whales") often try to buy a huge share in the first seconds and sell it to everyone else later. Many projects defend against this with launch limits: nobody may move too many tokens in one transfer, and nobody may hold too many tokens in one wallet. In this challenge you add those limits to a token.

## What you will build

The token `AntiWhaleToken` already has balances, approvals and transfers. You add three things:

- The limit checks inside `_transfer`.
- `setLimits`, which lets the owner change both limits, but never below a safe minimum.
- `removeLimits`, a one-way switch that turns the limits off for good once the launch is over.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It is the same as Ethereum's ERC-20.
- **Max transaction (`maxTxAmount`)**: the largest amount one transfer may move.
- **Max wallet (`maxWalletAmount`)**: the largest balance one wallet may hold.
- **Liquidity pool**: the contract (for example a PancakeSwap pair) that holds tokens so people can buy and sell. A buy is a transfer from the pool to the buyer. A sell is a transfer from the seller to the pool.
- **Exempt account**: an account the limits do not apply to, such as the owner who must move large amounts to set up the launch.
- **Basis point (bps)**: one hundredth of a percent. 10 bps is 0.1%, 10,000 bps is 100%.
- **Custom error**: a named reason for a revert. It can carry values, such as `MaxTxExceeded(amount, maxTxAmount)`.
- **`onlyOwner`**: a modifier already in the starter. It reverts with `NotOwner()` unless the caller is the owner.

## Your task

Open `src/AntiWhaleToken.sol` and fill in every `TODO`.

### 1. Limit checks in `_transfer`

Run these checks after the existing balance check and before any balance changes.

1. If `limitsActive` is false, skip all limit checks.
2. If `from` or `to` is in `isLimitExempt`, skip all limit checks.
3. If `amount` is greater than `maxTxAmount`, revert with `MaxTxExceeded(amount, maxTxAmount)`.
4. If `to` is not in `isPool`, compute `newBalance = balanceOf[to] + amount`. If `newBalance` is greater than `maxWalletAmount`, revert with `MaxWalletExceeded(newBalance, maxWalletAmount)`.

### 2. `setLimits(maxTxAmount_, maxWalletAmount_)` (owner only)

1. Revert with `LimitsAlreadyRemoved()` if `limitsActive` is false.
2. Revert with `LimitTooLow()` if either value is smaller than `minLimit()`.
3. Store both values and emit `LimitsUpdated(maxTxAmount_, maxWalletAmount_)`.

### 3. `removeLimits()` (owner only)

1. Revert with `LimitsAlreadyRemoved()` if `limitsActive` is already false.
2. Set `limitsActive` to false and emit `LimitsRemoved()`.

There is no function that turns the limits back on. That is on purpose.

## Example

Supply 1,000,000. `maxTxAmount` 10,000. `maxWalletAmount` 20,000. Alice holds 15,000.

```text
transfer(BOB, 10000)   by ALICE  -> ok, BOB holds 10000
transfer(BOB, 10001)   by ALICE  -> reverts MaxTxExceeded(10001, 10000)
BOB holds 15000, transfer(BOB, 5001) by ALICE
                                 -> reverts MaxWalletExceeded(20001, 20000)
transfer(POOL, 10000)  by ALICE  -> ok, even though POOL holds 500000 (pools skip max wallet)
transfer(POOL, 10001)  by ALICE  -> reverts MaxTxExceeded(10001, 10000) (sells are still size-limited)
transfer(BOB, 300000)  by OWNER  -> ok, the owner is exempt
setLimits(999, 20000)  by OWNER  -> reverts LimitTooLow() (minimum is 0.1% of supply = 1000)
removeLimits()         by OWNER  -> limits are gone, any amount can move
removeLimits()         by OWNER  -> reverts LimitsAlreadyRemoved()
```

## Rules

- Do not rename the contract, functions, events or errors. The tests use these names.
- A transfer of exactly `maxTxAmount` is allowed. A wallet holding exactly `maxWalletAmount` is allowed.
- Check the transfer size before the wallet size. An oversized transfer reports `MaxTxExceeded`.
- The limits must apply to `transferFrom` in the same way as to `transfer`.
- A reverted transfer must leave all balances unchanged.
- Transfers never change `totalSupply`.

## How to work on it

1. Read the starter contract from top to bottom. The constructor shows how the limits start out.
2. Fill in the `TODO`s one at a time and run the public tests after each one.
3. The public tests in `test/AntiWhaleToken.t.sol` are read-only. Read them: each test name says which rule it checks.
4. When all public tests pass, submit. A hidden test suite checks more edge cases, such as exact boundaries, buys from the pool and `transferFrom`.

## For coders

Signatures:

```solidity
constructor(uint256 initialSupply, uint256 maxTxAmount_, uint256 maxWalletAmount_)
function minLimit() public view returns (uint256)            // totalSupply * 10 / 10_000
function setLimits(uint256 maxTxAmount_, uint256 maxWalletAmount_) external   // owner only
function removeLimits() external                              // owner only, one way
function setLimitExempt(address account, bool exempt) external   // provided
function setPool(address pool, bool isPool_) external            // provided

error MaxTxExceeded(uint256 amount, uint256 maxTxAmount);
error MaxWalletExceeded(uint256 newBalance, uint256 maxWalletAmount);
error LimitTooLow();
error LimitsAlreadyRemoved();
```

Edge cases:

- The deployer is the owner and is limit-exempt from the constructor on.
- A pool skips only the max wallet rule, and only as the recipient. Buys (pool to user) are checked against both rules. Sells (user to pool) are checked against the max transaction rule.
- `setLimits` may set a value exactly equal to `minLimit()`.
- New limits apply to the next transfer. Wallets that already hold more than a lowered `maxWalletAmount` keep their tokens, but cannot receive more.
- The test runner does not capture logs, so events are not graded automatically. Emit them anyway: wallets and BscScan depend on them.
