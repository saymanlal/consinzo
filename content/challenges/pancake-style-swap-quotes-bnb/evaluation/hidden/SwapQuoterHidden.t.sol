// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/SwapQuoter.sol";

contract SwapQuoterHiddenTest is Test {
    SwapQuoter internal quoter;

    function setUp() public {
        quoter = new SwapQuoter();
    }

    function _three() internal pure returns (uint256[] memory rIn, uint256[] memory rOut) {
        rIn = new uint256[](3);
        rOut = new uint256[](3);
        rIn[0] = 50 ether;
        rOut[0] = 20_000 ether;
        rIn[1] = 40_000 ether;
        rOut[1] = 80 ether;
        rIn[2] = 300 ether;
        rOut[2] = 900_000 ether;
    }

    function testHiddenFeeIsQuarterPercentNotThirty() public {
        uint256 out = quoter.getAmountOut(1 ether, 100 ether, 100 ether);
        assertEq(out, 987648209114086982);
        // A 0.30% fee (Uniswap v2 style, 997 / 1000) would return this smaller amount.
        assertGt(out, 987158034397061298);
        // With no fee at all the answer would be this larger amount.
        assertLt(out, 990099009900990099);
        assertEq(quoter.FEE_NUMERATOR(), 9975);
        assertEq(quoter.FEE_DENOMINATOR(), 10000);
    }

    function testHiddenTinyAmountsRoundInThePoolsFavour() public {
        // Output rounds down, even to zero.
        assertEq(quoter.getAmountOut(1, 1_000, 1_000), 0);
        assertEq(quoter.getAmountOut(2, 1_000, 1_000), 1);
        assertEq(quoter.getAmountOut(1_000, 1_000, 1_000), 499);
        // Input rounds up.
        assertEq(quoter.getAmountIn(1, 1_000, 1_000), 2);
        assertEq(quoter.getAmountIn(999, 1_000, 1_000), 1_001_504);
    }

    function testHiddenPayingTheQuotedInputAlwaysBuysTheOutput() public {
        uint256 reserveIn = 123_456 ether;
        uint256 reserveOut = 7_890 ether;
        uint256[4] memory wanted = [uint256(1), 1 ether, 77 ether + 12345, 7_889 ether];
        for (uint256 i = 0; i < wanted.length; i++) {
            uint256 pay = quoter.getAmountIn(wanted[i], reserveIn, reserveOut);
            assertGe(quoter.getAmountOut(pay, reserveIn, reserveOut), wanted[i]);
            // And it is not wastefully high: one unit less is not enough (or buys nothing extra).
            if (pay > 1) {
                assertLe(quoter.getAmountOut(pay - 1, reserveIn, reserveOut), wanted[i]);
            }
        }
    }

    function testHiddenSwapNeverLowersTheProductK() public {
        uint256 reserveIn = 3_333 ether;
        uint256 reserveOut = 55_555 ether;
        uint256[4] memory inputs = [uint256(1), 12345, 9 ether, 100_000 ether];
        for (uint256 i = 0; i < inputs.length; i++) {
            uint256 out = quoter.getAmountOut(inputs[i], reserveIn, reserveOut);
            assertLt(out, reserveOut);
            assertGe((reserveIn + inputs[i]) * (reserveOut - out), reserveIn * reserveOut);
        }
    }

    function testHiddenBiggerTradesGetWorsePrices() public {
        uint256 small = quoter.getAmountOut(1 ether, 1_000 ether, 1_000 ether);
        uint256 big = quoter.getAmountOut(100 ether, 1_000 ether, 1_000 ether);
        assertGt(big, small);
        assertLt(big, small * 100);
        // The quote (no fee, no impact) is always better than a real swap.
        assertGt(quoter.quote(1 ether, 1_000 ether, 1_000 ether), small);
    }

    function testHiddenThreeHopForwardAndBackward() public {
        (uint256[] memory rIn, uint256[] memory rOut) = _three();

        uint256[] memory outs = quoter.getAmountsOut(1 ether, rIn, rOut);
        assertEq(outs.length, 4);
        assertEq(outs[0], 1 ether);
        assertEq(outs[1], 391195646845433599686);
        assertEq(outs[2], 772895379836915001);
        assertEq(outs[3], 2306960818296862747498);

        uint256[] memory ins = quoter.getAmountsIn(1_000 ether, rIn, rOut);
        assertEq(ins.length, 4);
        assertEq(ins[3], 1_000 ether);
        assertEq(ins[2], 334540466851221491);
        assertEq(ins[1], 168393638147288568851);
        assertEq(ins[0], 425622801956596129);

        // Paying the quoted input through the whole path delivers at least the target.
        uint256[] memory check = quoter.getAmountsOut(ins[0], rIn, rOut);
        assertGe(check[3], 1_000 ether);
    }

    function testHiddenSingleHopPathMatchesDirectQuote() public {
        uint256[] memory rIn = new uint256[](1);
        uint256[] memory rOut = new uint256[](1);
        rIn[0] = 1_000 ether;
        rOut[0] = 250_000 ether;

        uint256[] memory outs = quoter.getAmountsOut(10 ether, rIn, rOut);
        assertEq(outs.length, 2);
        assertEq(outs[1], quoter.getAmountOut(10 ether, 1_000 ether, 250_000 ether));

        uint256[] memory ins = quoter.getAmountsIn(500 ether, rIn, rOut);
        assertEq(ins[0], quoter.getAmountIn(500 ether, 1_000 ether, 250_000 ether));
        assertEq(ins[1], 500 ether);
    }

    function testHiddenInvalidPaths() public {
        uint256[] memory empty = new uint256[](0);
        uint256[] memory one = new uint256[](1);
        uint256[] memory two = new uint256[](2);
        one[0] = 1 ether;
        two[0] = 1 ether;
        two[1] = 1 ether;

        vm.expectRevert(SwapQuoter.InvalidPath.selector);
        quoter.getAmountsOut(1 ether, empty, empty);
        vm.expectRevert(SwapQuoter.InvalidPath.selector);
        quoter.getAmountsOut(1 ether, one, two);
        vm.expectRevert(SwapQuoter.InvalidPath.selector);
        quoter.getAmountsIn(1 ether, empty, empty);
        vm.expectRevert(SwapQuoter.InvalidPath.selector);
        quoter.getAmountsIn(1 ether, two, one);
    }

    function testHiddenEmptyPoolsAreRejected() public {
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.quote(1 ether, 0, 1 ether);
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.quote(1 ether, 1 ether, 0);
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountOut(1 ether, 0, 1 ether);
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountOut(1 ether, 1 ether, 0);
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountIn(1 ether, 0, 2 ether);
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountIn(2 ether + 1, 1 ether, 2 ether);

        // A hop in the middle of a path that cannot deliver also fails.
        uint256[] memory rIn = new uint256[](2);
        uint256[] memory rOut = new uint256[](2);
        rIn[0] = 10 ether;
        rOut[0] = 10 ether;
        rIn[1] = 10 ether;
        rOut[1] = 0;
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountsOut(1 ether, rIn, rOut);
    }
}
