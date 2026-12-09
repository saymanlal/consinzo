# PancakeSwap-Style Swap Quotes (BNB Chain / Solidity)

PancakeSwap v2, the best-known DEX on BNB Smart Chain, prices every swap with the constant
product formula and a 0.25% fee. Its router library exposes the same helper functions you build
here.

Concepts used in this challenge:

- **Automated market maker (AMM)**: a pool contract that trades against anyone using a formula instead of an order book.
- **Constant product, `x * y = k`**: the product of the two reserves never goes down in a swap. Large trades move the price more than small ones.
- **Fee as a fraction**: 0.25% is taken from the input by counting only `9975 / 10000` of it. The rest stays in the pool for liquidity providers.
- **Rounding direction**: integer division rounds down. Protocols always round so the rounding error goes to the pool: outputs down, required inputs up.
- **`pure` functions**: read no storage and no chain data. They cost no gas when called off-chain, which is how front ends show quotes.
- **`calldata` arrays and `memory` arrays**: inputs are read straight from calldata; results are built with `new uint256[](n)`.

Numbers to check your work (18-decimal units, pool 100 / 100):

| Call | Result |
| --- | --- |
| `quote(1e18, 100e18, 100e18)` | `1000000000000000000` |
| `getAmountOut(1e18, 100e18, 100e18)` | `987648209114086982` |
| `getAmountIn(1e18, 100e18, 100e18)` | `1012632591579960002` |

Further reading:

- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity integer division and rounding: https://docs.soliditylang.org/en/v0.8.28/types.html#division
- Solidity `pure` functions: https://docs.soliditylang.org/en/v0.8.28/contracts.html#pure-functions
