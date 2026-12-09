# PancakeSwap-Style Swap Quotes

When you swap BNB for another token on a decentralised exchange such as PancakeSwap, the app shows "You will receive about 2,469 CAKE" before you confirm. Nobody sets that price by hand. It comes from a short formula applied to the two token balances sitting in the pool. In this challenge you write that formula.

## What you will build

A contract called `SwapQuoter` with five pure functions. Pure means they only calculate: they store nothing and move no tokens.

- `quote`: the fair exchange at the pool's current ratio, with no fee.
- `getAmountOut`: "I sell exactly this much. How much do I get?"
- `getAmountIn`: "I want exactly this much. How much must I pay?"
- `getAmountsOut` and `getAmountsIn`: the same two questions for a route through several pools.

## What you need to know

- **Liquidity pool**: a contract holding two tokens, for example BNB and CAKE. Traders swap against it.
- **Reserves**: how much of each token the pool holds. `reserveIn` is the token you pay with, `reserveOut` is the token you receive.
- **Constant product rule**: the pool keeps `reserveIn * reserveOut` (called `k`) from going down. If you add to one side, you may take from the other only as much as keeps the product at least the same.
- **Price impact**: the bigger your trade compared with the pool, the worse your price. This falls out of the rule above.
- **Swap fee**: this pool keeps 0.25% of what you pay in. Only 99.75% of your input counts for the swap.
- **Integer maths**: Solidity has no decimals. `7 / 2` is `3`. So 99.75% is written as "times 9975, divided by 10000".
- **Hop**: one swap in one pool. A route BNB -> CAKE -> BUSD has two hops.

## The formulas

```text
quote:         amountB   = amountA * reserveB / reserveA

getAmountOut:  inWithFee = amountIn * 9975
               amountOut = inWithFee * reserveOut / (reserveIn * 10000 + inWithFee)

getAmountIn:   amountIn  = reserveIn * amountOut * 10000
                           / ((reserveOut - amountOut) * 9975)  + 1
```

Always multiply first and divide last. The `+ 1` in `getAmountIn` rounds the result up, so the pool is never paid too little.

## Your task

Open `src/SwapQuoter.sol` and replace every `TODO`. The errors and the two fee constants are already there.

1. **`quote(amountA, reserveA, reserveB)`**
   - `amountA == 0` reverts with `InsufficientAmount()`.
   - A reserve of 0 reverts with `InsufficientLiquidity()`.
2. **`getAmountOut(amountIn, reserveIn, reserveOut)`**
   - `amountIn == 0` reverts with `InsufficientInputAmount()`.
   - A reserve of 0 reverts with `InsufficientLiquidity()`.
3. **`getAmountIn(amountOut, reserveIn, reserveOut)`**
   - `amountOut == 0` reverts with `InsufficientOutputAmount()`.
   - A reserve of 0, or `amountOut >= reserveOut`, reverts with `InsufficientLiquidity()`. A pool can never be emptied completely.
4. **`getAmountsOut(amountIn, reservesIn, reservesOut)`**
   - Hop `i` uses the pool `(reservesIn[i], reservesOut[i])`.
   - No hops, or two arrays of different length, reverts with `InvalidPath()`.
   - Return an array with one more entry than there are hops: `amounts[0] = amountIn`, and `amounts[i + 1]` is the output of hop `i`.
5. **`getAmountsIn(amountOut, reservesIn, reservesOut)`**
   - Same path rules. The last entry is `amountOut`. Fill the array from the back: `amounts[i]` is the input hop `i` needs to deliver `amounts[i + 1]`.

In every function, check the amount first and the reserves second.

## Example

A pool holds 100 token A and 100 token B (shown here in whole tokens; the contract uses 18 decimals).

```text
quote(1, 100, 100)          -> 1                      no fee, no price impact
getAmountOut(1, 100, 100)   -> 0.987648209114086982   fee and price impact included
getAmountIn(1, 100, 100)    -> 1.012632591579960002   you pay more than 1 to receive exactly 1
getAmountIn(100, 100, 100)  -> reverts InsufficientLiquidity()
```

Two hops, BNB -> CAKE in a pool of 50 BNB / 20,000 CAKE, then CAKE -> BUSD in a pool of 40,000 CAKE / 80 BUSD:

```text
getAmountsOut(1 BNB, [50, 40000], [20000, 80])
  -> [1, 391.195646845433599686, 0.772895379836915001]
```

## Rules

- Do not rename the contract, functions, constants or errors. The tests use these names.
- Use the fee constants `FEE_NUMERATOR` (9975) and `FEE_DENOMINATOR` (10000).
- `getAmountOut` rounds down. It may return 0 for a tiny input; that is not an error.
- `getAmountIn` rounds up with `+ 1`.
- The functions must stay `pure`.

## For coders

Signatures:

```solidity
function quote(uint256 amountA, uint256 reserveA, uint256 reserveB) public pure returns (uint256 amountB)
function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256 amountOut)
function getAmountIn(uint256 amountOut, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256 amountIn)
function getAmountsOut(uint256 amountIn, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
    external pure returns (uint256[] memory amounts)
function getAmountsIn(uint256 amountOut, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
    external pure returns (uint256[] memory amounts)

error InsufficientAmount();
error InsufficientInputAmount();
error InsufficientOutputAmount();
error InsufficientLiquidity();
error InvalidPath();
```

Properties the hidden tests rely on:

- Paying `getAmountIn(x)` into `getAmountOut` returns at least `x`.
- After any quoted swap, `(reserveIn + amountIn) * (reserveOut - amountOut) >= reserveIn * reserveOut`.
- A real router takes token addresses and reads the reserves from each pair contract. Here the reserves are passed in directly so you can focus on the maths.
- A descending loop over an unsigned index must not run below zero: `for (uint256 i = hops; i > 0; i--)` and use `i - 1` inside.

## How to work on it

1. Read `test/SwapQuoter.t.sol`. Each test shows inputs and the exact expected result.
2. Start with `quote`, then `getAmountOut`, then `getAmountIn`. Run the tests after each.
3. Build the two path functions on top of the single-pool functions.
4. Submit. Hidden tests check rounding on tiny numbers, three-hop routes, bad paths and empty pools.
