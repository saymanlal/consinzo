// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title SwapQuoter
/// @notice Price maths of a PancakeSwap-style constant product pool (x * y = k)
///         with a 0.25% swap fee. Pure functions: nothing is stored, nothing is moved.
contract SwapQuoter {
    error InsufficientAmount();
    error InsufficientInputAmount();
    error InsufficientOutputAmount();
    error InsufficientLiquidity();
    error InvalidPath();

    /// 0.25% fee: out of every 10,000 units paid in, 9,975 count towards the swap.
    uint256 public constant FEE_NUMERATOR = 9975;
    uint256 public constant FEE_DENOMINATOR = 10000;

    function quote(uint256 amountA, uint256 reserveA, uint256 reserveB) public pure returns (uint256 amountB) {
        if (amountA == 0) revert InsufficientAmount();
        if (reserveA == 0 || reserveB == 0) revert InsufficientLiquidity();
        amountB = (amountA * reserveB) / reserveA;
    }

    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut)
        public
        pure
        returns (uint256 amountOut)
    {
        if (amountIn == 0) revert InsufficientInputAmount();
        if (reserveIn == 0 || reserveOut == 0) revert InsufficientLiquidity();
        uint256 amountInWithFee = amountIn * FEE_NUMERATOR;
        amountOut = (amountInWithFee * reserveOut) / (reserveIn * FEE_DENOMINATOR + amountInWithFee);
    }

    function getAmountIn(uint256 amountOut, uint256 reserveIn, uint256 reserveOut)
        public
        pure
        returns (uint256 amountIn)
    {
        if (amountOut == 0) revert InsufficientOutputAmount();
        if (reserveIn == 0 || reserveOut == 0 || amountOut >= reserveOut) revert InsufficientLiquidity();
        uint256 numerator = reserveIn * amountOut * FEE_DENOMINATOR;
        uint256 denominator = (reserveOut - amountOut) * FEE_NUMERATOR;
        amountIn = numerator / denominator + 1;
    }

    function getAmountsOut(uint256 amountIn, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
        external
        pure
        returns (uint256[] memory amounts)
    {
        uint256 hops = reservesIn.length;
        if (hops == 0 || hops != reservesOut.length) revert InvalidPath();
        amounts = new uint256[](hops + 1);
        amounts[0] = amountIn;
        for (uint256 i = 0; i < hops; i++) {
            amounts[i + 1] = getAmountOut(amounts[i], reservesIn[i], reservesOut[i]);
        }
    }

    function getAmountsIn(uint256 amountOut, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
        external
        pure
        returns (uint256[] memory amounts)
    {
        uint256 hops = reservesIn.length;
        if (hops == 0 || hops != reservesOut.length) revert InvalidPath();
        amounts = new uint256[](hops + 1);
        amounts[hops] = amountOut;
        for (uint256 i = hops; i > 0; i--) {
            amounts[i - 1] = getAmountIn(amounts[i], reservesIn[i - 1], reservesOut[i - 1]);
        }
    }
}
