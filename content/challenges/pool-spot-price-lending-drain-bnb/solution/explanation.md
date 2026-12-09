# Reference Solution Explanation

## Root cause

```solidity
function collateralPrice() public view returns (uint256) {
    (uint256 reserveCollateral, uint256 reserveStable) = pair.getReserves();
    if (reserveCollateral == 0) revert InvalidPrice();
    return (reserveStable * PRICE_SCALE) / reserveCollateral;
}
```

The lender asks the pool what the collateral is worth. The reserves of a pool are whatever the last trader left behind, so the borrower decides the answer. `borrow` and `withdrawCollateral` both trust it through `_borrowLimit`.

## The exploit in numbers

- Pool: 1,000 CAKE / 10,000 BUSD. Lender cash: 50,000 BUSD. Attacker: 100 CAKE.
- Swap 90,000 BUSD in. The pool becomes 100 CAKE / 100,000 BUSD and the attacker receives 900 CAKE. Spot price: 1,000.
- Deposit 100 CAKE. The lender computes a value of 100,000 BUSD and a limit of 50,000.
- Borrow 50,000 BUSD.
- Swap the 900 CAKE back and receive 90,000 BUSD. The pool is as it was.

Profit: 50,000 BUSD for collateral worth 1,000. The mock pool has no fee; on a real pool the round trip costs about half a percent of the trade, which changes nothing.

## Fix

```solidity
function collateralPrice() public view returns (uint256) {
    (uint256 price, uint256 updatedAt) = priceFeed.latestPrice();
    if (price == 0) revert InvalidPrice();
    if (updatedAt > block.timestamp || block.timestamp - updatedAt > MAX_PRICE_AGE) revert StalePrice();
    return price;
}
```

The price now comes from the independent feed, which a swap cannot move. Because every limit goes through `collateralPrice()`, this one change protects both `borrow` and `withdrawCollateral`.

Two checks make the feed safe to rely on:

- **Zero price.** A feed that is broken or not yet initialised may report zero. Without the check every borrow limit would be zero, and in other designs a zero price leads to division errors or free liquidations.
- **Age.** If the feed stops updating, its last answer slowly becomes wrong. The lender refuses to price collateral rather than guess. The comparison uses `>` so an answer exactly `MAX_PRICE_AGE` old is still valid, and a timestamp from the future is treated as stale instead of underflowing.

The `pair` variable stays in the contract because the interface must not change, but nothing reads it any more.

## Why users with no debt can still leave

`withdrawCollateral` only asks for a price when the caller has debt. If the feed is down, people without loans are not locked in. This was already true in the starter and the patch keeps it.

## Pitfalls

- **Falling back to the pool when the feed is stale.** The attacker then waits for a quiet hour, or attacks a market whose feed is slow, and runs the same exploit.
- **Taking the average, the minimum or the maximum of feed and pool.** The minimum stops this particular drain but lets an attacker push the price down and lock out honest borrowers; any formula that includes the spot price is still attacker-controlled.
- **Capping how far the pool may differ from the feed.** It adds complexity and still lets the attacker choose the price within the band.
- **Patching `borrow` only.** A borrower with an open loan could pump the pool and withdraw the collateral, leaving the debt unbacked.
- **Blocking contracts or same-block actions.** Flash loans make the attack convenient, not possible. A well-funded attacker can do it without one.
