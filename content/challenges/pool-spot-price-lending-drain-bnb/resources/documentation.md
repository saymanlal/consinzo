# Spot Prices, Oracles and Lending (BNB Chain / Solidity)

## How a pool sets its price

A constant-product pool keeps `reserveA * reserveB` unchanged by a swap (ignoring fees). Its price is the ratio of the reserves. Buying token A removes A and adds B, so the price of A rises. The price change depends only on the trade size compared with the pool size:

| Pool before | Trade | Pool after | Spot price of CAKE |
| --- | --- | --- | --- |
| 1,000 CAKE / 10,000 BUSD | none | 1,000 / 10,000 | 10 |
| 1,000 CAKE / 10,000 BUSD | buy with 10,000 BUSD | 500 / 20,000 | 40 |
| 1,000 CAKE / 10,000 BUSD | buy with 90,000 BUSD | 100 / 100,000 | 1,000 |

Selling the CAKE back restores the reserves. Apart from swap fees, moving the price and moving it back costs the trader nothing.

## Why this breaks lending

A lender that reads the reserves treats a number the borrower controls as a fact. Inside one transaction an attacker can raise the price, borrow against the inflated collateral value and undo the trade. Flash loans remove the need for capital, so the size of the pool is no protection.

The same bug works in the other direction. A pool price pushed down can block honest borrowers or, in protocols with liquidations, get healthy loans liquidated.

## Safer price sources

- **Oracle networks** report a price aggregated off-chain from many markets. One pool cannot move it. Always check that the answer is positive and recent.
- **Time-weighted average prices (TWAP)** average a pool's price over many blocks. Manipulating them requires holding the price away from the market for the whole window, which is expensive, though thin pools remain risky.
- **Never mix in the spot price as a fallback.** An attacker only has to trigger the fallback condition.

## Checking a feed

```solidity
(uint256 price, uint256 updatedAt) = feed.latestPrice();
if (price == 0) revert InvalidPrice();
if (block.timestamp - updatedAt > MAX_PRICE_AGE) revert StalePrice();
```

A stale price is dangerous because the market may have moved since the last update. Refusing to lend for a while is far cheaper than lending against a wrong price.

## Further reading

- Oracles on BNB Smart Chain: https://docs.bnbchain.org/bnb-smart-chain/developers/oracles/
- Solidity security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
- BEP-20 specification: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
