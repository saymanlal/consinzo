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

    /// Fair-price conversion with no fee and no price impact. Used when adding liquidity:
    /// "how much of token B matches `amountA` of token A at the pool's current ratio?"
    function quote(uint256 amountA, uint256 reserveA, uint256 reserveB) public pure returns (uint256 amountB) {
        // TODO:
        // 1. amountA == 0 -> InsufficientAmount. Either reserve == 0 -> InsufficientLiquidity.
        // 2. amountB = amountA * reserveB / reserveA
        revert("NOT_IMPLEMENTED");
    }

    /// Tokens received for selling exactly `amountIn` into the pool.
    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut)
        public
        pure
        returns (uint256 amountOut)
    {
        // TODO:
        // 1. amountIn == 0 -> InsufficientInputAmount. Either reserve == 0 -> InsufficientLiquidity.
        // 2. amountInWithFee = amountIn * FEE_NUMERATOR
        //    amountOut = amountInWithFee * reserveOut / (reserveIn * FEE_DENOMINATOR + amountInWithFee)
        //    Integer division rounds down, which is what we want here.
        revert("NOT_IMPLEMENTED");
    }

    /// Tokens that must be paid in to receive exactly `amountOut`.
    function getAmountIn(uint256 amountOut, uint256 reserveIn, uint256 reserveOut)
        public
        pure
        returns (uint256 amountIn)
    {
        // TODO:
        // 1. amountOut == 0 -> InsufficientOutputAmount.
        //    Either reserve == 0, or amountOut >= reserveOut -> InsufficientLiquidity.
        // 2. amountIn = reserveIn * amountOut * FEE_DENOMINATOR
        //               / ((reserveOut - amountOut) * FEE_NUMERATOR)  + 1
        //    The "+ 1" rounds up so the pool is never short-changed.
        revert("NOT_IMPLEMENTED");
    }

    /// Multi-hop quote. Hop i trades against a pool with reserves (reservesIn[i], reservesOut[i]).
    /// amounts[0] is amountIn, amounts[i + 1] is the output of hop i.
    function getAmountsOut(uint256 amountIn, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
        external
        pure
        returns (uint256[] memory amounts)
    {
        // TODO:
        // 1. No hops, or arrays of different length -> InvalidPath.
        // 2. amounts has (hops + 1) entries. Walk forward with getAmountOut.
        revert("NOT_IMPLEMENTED");
    }

    /// Multi-hop reverse quote. amounts[hops] is amountOut, amounts[0] is what you must pay.
    function getAmountsIn(uint256 amountOut, uint256[] calldata reservesIn, uint256[] calldata reservesOut)
        external
        pure
        returns (uint256[] memory amounts)
    {
        // TODO:
        // 1. No hops, or arrays of different length -> InvalidPath.
        // 2. amounts has (hops + 1) entries. Walk BACKWARDS from the last hop with getAmountIn.
        revert("NOT_IMPLEMENTED");
    }
}
