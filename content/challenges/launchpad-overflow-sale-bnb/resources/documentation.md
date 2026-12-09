# Overflow Token Sales (BNB Chain / Solidity)

Launchpads on BNB Smart Chain sell new BEP-20 tokens for BNB or another token. Two sale styles are
common:

- **Fixed cap, first come first served**: the sale closes when the target is reached. Bots and
  high gas bidders take most of it.
- **Overflow method**: the sale stays open for a fixed time and accepts any amount. Allocation is
  pro rata. Being early gives no advantage. PancakeSwap's IFOs made this style popular.

## The math

```text
total <= target:   tokens = c * tokensForSale / target        refund = 0
total >  target:   tokens = c * tokensForSale / total         refund = c * (total - target) / total
```

Example with a 100 BNB target, 200 BNB committed, and a buyer who committed 10 BNB: the sale is 2x
oversubscribed, so 5 BNB buy tokens and 5 BNB come back.

## Solidity concepts used

- **`payable` and `msg.value`**: how a function receives BNB.
- **`block.timestamp`**: seconds since 1970, set by the block. Good enough for windows of hours or
  days. Do not use it for randomness.
- **Integer division rounds down.** Always multiply before dividing. Decide who gets the rounding
  error. In a contract that holds funds for many people, round payouts down so the contract can
  never owe more than it has.
- **Sending BNB**: `(bool ok, ) = to.call{value: amount}("");` and check `ok`.
- **Checks-effects-interactions**: validate, then update storage, then call other contracts. This
  order stops reentrancy, where a receiver calls back into your function before it has finished.
- **Pull payments**: each buyer calls `claim` for their own tokens. The contract does not loop
  over all buyers, so the gas cost does not grow with the size of the sale.

Further reading:

- BEP-20 standard: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
- Solidity units and global variables: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
