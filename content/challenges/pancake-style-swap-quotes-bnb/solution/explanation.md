# Solution: PancakeSwap-Style Swap Quotes

## Where the formula comes from

A constant product pool allows any trade that does not lower `k = reserveIn * reserveOut`. Let
`x` be the part of the input that counts (after the fee) and `y` the output:

```text
(reserveIn + x) * (reserveOut - y) = reserveIn * reserveOut
y = x * reserveOut / (reserveIn + x)
```

With a 0.25% fee, `x = amountIn * 9975 / 10000`. Substituting and multiplying the top and bottom by
10000 removes the fraction, which gives the form used in the code.

## 1. quote

```solidity
if (amountA == 0) revert InsufficientAmount();
if (reserveA == 0 || reserveB == 0) revert InsufficientLiquidity();
amountB = (amountA * reserveB) / reserveA;
```

A plain ratio. It answers "what is this worth at the current price" and is used when adding
liquidity, not for swaps: it ignores both the fee and price impact.

## 2. getAmountOut

```solidity
uint256 amountInWithFee = amountIn * FEE_NUMERATOR;
amountOut = (amountInWithFee * reserveOut) / (reserveIn * FEE_DENOMINATOR + amountInWithFee);
```

One division, at the very end. Integer division rounds down, so the trader receives at most what
the curve allows and `k` can only stay equal or grow. The fee stays in the pool, which is how
liquidity providers earn.

## 3. getAmountIn

```solidity
if (reserveIn == 0 || reserveOut == 0 || amountOut >= reserveOut) revert InsufficientLiquidity();
uint256 numerator = reserveIn * amountOut * FEE_DENOMINATOR;
uint256 denominator = (reserveOut - amountOut) * FEE_NUMERATOR;
amountIn = numerator / denominator + 1;
```

This is the same equation solved for the input. Two details:

- `amountOut >= reserveOut` must be rejected. Taking the whole reserve would need an infinite
  input (the denominator becomes 0), and more than the reserve would underflow.
- The division rounds down, but here rounding down would favour the trader: the quoted input could
  buy one unit less than asked. Adding 1 guarantees `getAmountOut(getAmountIn(x)) >= x`.

## 4. Paths

```solidity
amounts = new uint256[](hops + 1);
amounts[0] = amountIn;
for (uint256 i = 0; i < hops; i++) {
    amounts[i + 1] = getAmountOut(amounts[i], reservesIn[i], reservesOut[i]);
}
```

Forwards, each hop's output is the next hop's input. Backwards is the mirror image:

```solidity
amounts[hops] = amountOut;
for (uint256 i = hops; i > 0; i--) {
    amounts[i - 1] = getAmountIn(amounts[i], reservesIn[i - 1], reservesOut[i - 1]);
}
```

The loop counts from `hops` down to 1 and uses `i - 1` as the index. Writing
`for (uint256 i = hops - 1; i >= 0; i--)` never ends correctly: an unsigned `i` cannot go below 0,
so `i--` panics after the last step.

Errors from the single-pool functions bubble up, so a path with an empty pool or a zero amount
fails with the same error a direct call would give.

## Pitfalls

- Copying Uniswap v2 constants (997 / 1000). PancakeSwap v2 charges 0.25%, not 0.30%.
- `amountIn * 9975 / 10000` computed first and then used in the curve loses precision twice.
- Rounding `getAmountOut` up lets traders slowly drain the pool one unit at a time.
- Returning an array with `hops` entries instead of `hops + 1`.
