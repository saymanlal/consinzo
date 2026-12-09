# Stop a Lending Drain Caused by a Pool Spot Price

`SpotPriceLender` is a small lending market on BNB Chain. You deposit CAKE as collateral and borrow BUSD, a stablecoin, against it. The rule is simple: you may borrow up to half of what your collateral is worth.

To know what CAKE is worth, the lender looks at a PancakeSwap-style liquidity pool and divides the BUSD in the pool by the CAKE in the pool. That number is called the **spot price**. It is the bug. Anyone can change it with one big trade, and several real lending protocols on BNB Chain have lost millions of dollars this way.

This is a security mission. The contract in `src/SpotPriceLender.sol` contains the vulnerability. Your job is to fix it.

## What you need to know

- **Collateral**: tokens you lock up so the lender is safe if you never repay.
- **Loan-to-value (LTV)**: how much you may borrow compared with your collateral's value. Here it is 50%.
- **Liquidity pool**: a contract holding two tokens that lets anyone swap one for the other. The price it offers depends only on how much of each token it holds.
- **Reserves**: the amounts of the two tokens inside the pool.
- **Spot price**: the pool's price right now, `reserveStable / reserveCollateral`. A big swap moves it a lot.
- **Flash loan**: a loan with no collateral that must be repaid inside the same transaction. It gives an attacker huge capital for a few moments.
- **Price feed (oracle)**: a separate contract that reports a market price gathered from many sources. A single trade in one pool does not move it.
- **Stale price**: a feed answer that has not been updated for too long and may no longer be true.

## The attack

The pool holds 1,000 CAKE and 10,000 BUSD, so 1 CAKE costs 10 BUSD. The lender holds 50,000 BUSD. The attacker owns 100 CAKE, honestly worth 1,000 BUSD, which should allow a loan of 500 BUSD.

1. The attacker takes a flash loan of 90,000 BUSD and swaps it for CAKE in the pool. The pool now holds 100 CAKE and 100,000 BUSD. Its spot price jumped from 10 to 1,000 BUSD per CAKE.
2. The attacker deposits the 100 CAKE into the lender. The lender reads the pool and believes they are worth 100,000 BUSD.
3. The attacker borrows 50,000 BUSD, which is everything the lender has.
4. The attacker swaps the CAKE bought in step 1 back into the pool, gets the 90,000 BUSD back and repays the flash loan.

The attacker walks away with 50,000 BUSD and leaves behind 100 CAKE worth 1,000 BUSD. The lender's depositors lose the rest. All four steps fit in one transaction.

## Your task

Patch `src/SpotPriceLender.sol` so the pool can no longer influence how collateral is valued.

1. `collateralPrice()` must return the price reported by `priceFeed.latestPrice()`. The lender already stores the feed's address; it just never uses it.
2. Revert with `InvalidPrice()` if the feed reports a price of zero.
3. Revert with `StalePrice()` if the feed's answer is older than `MAX_PRICE_AGE` (1 hour). An answer that is exactly 1 hour old is still accepted.
4. Never use the pool's reserves as a price, not even as a fallback when the feed fails.

Everything else must keep working exactly as before.

## Example after the fix

The feed reports 10 BUSD per CAKE.

- Alice deposits 100 CAKE. `maxBorrow(alice)` is 500 BUSD. She borrows 500. One more wei fails with `InsufficientCollateral()`.
- The attacker swaps 90,000 BUSD into the pool. The pool price is now 1,000, but `collateralPrice()` still returns 10. With 100 CAKE the attacker can borrow 500 BUSD and not a wei more.
- Nobody updates the feed for more than an hour. `borrow` now fails with `StalePrice()` until the feed is updated again.
- A user with no debt can still withdraw all collateral while the feed is stale.

## Rules

- Keep every function, error, event, constant and public variable. The constructor keeps its four arguments.
- A user may borrow up to `collateral * price * 50%`, using the feed price.
- `withdrawCollateral` must leave enough collateral for the remaining debt, at the feed price. A user with zero debt can always withdraw.
- Honest users must not be blocked when someone pushes the pool price down.
- Use the custom errors already declared.

## Interface (unchanged)

```solidity
function collateralPrice() external view returns (uint256);      // BUSD per CAKE, scaled by 1e18
function maxBorrow(address user) external view returns (uint256);
function depositCollateral(uint256 amount) external;
function borrow(uint256 amount) external;
function repay(uint256 amount) external;
function withdrawCollateral(uint256 amount) external;

// The feed the lender must read
interface IPriceFeed {
    function latestPrice() external view returns (uint256 price, uint256 updatedAt);
}
```

`price` uses the same scale as the old pool calculation: `10e18` means 10 BUSD for 1 CAKE. `updatedAt` is a Unix timestamp to compare with `block.timestamp`.

## What the tests check

- Normal use: deposit, borrow up to the limit, repay and withdraw.
- A large swap in the pool changes neither `collateralPrice()` nor anyone's borrow limit.
- The full attack, step by step and inside a single transaction, no longer takes more than an honest loan.
- A borrower cannot pull collateral out from under a loan by pumping the pool.
- Stale and zero feed prices are rejected, and the pool is never used as a fallback.

## How to work on it

Edit `src/SpotPriceLender.sol`. The test file `test/SpotPriceLender.t.sol` contains a mock token, a mock pool with real swap maths and a mock feed, so you can read exactly how the attack moves the price. Two public tests pass on the vulnerable code and three fail; your patch must make all of them pass.
