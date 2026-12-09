// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/SwapQuoter.sol";

contract SwapQuoterTest is Test {
    SwapQuoter internal quoter;

    function setUp() public {
        quoter = new SwapQuoter();
    }

    function testQuoteUsesPoolRatioWithoutFee() public {
        // Pool: 1,000 BNB and 250,000 CAKE, so 1 BNB is worth 250 CAKE.
        assertEq(quoter.quote(2 ether, 1_000 ether, 250_000 ether), 500 ether);
        assertEq(quoter.quote(500 ether, 250_000 ether, 1_000 ether), 2 ether);

        vm.expectRevert(SwapQuoter.InsufficientAmount.selector);
        quoter.quote(0, 1_000 ether, 250_000 ether);
    }

    function testGetAmountOutAppliesFeeAndPriceImpact() public {
        // Balanced pool 100 / 100: selling 1 token returns a bit less than 1.
        assertEq(quoter.getAmountOut(1 ether, 100 ether, 100 ether), 987648209114086982);
        // 10 BNB into the 1,000 BNB / 250,000 CAKE pool.
        assertEq(quoter.getAmountOut(10 ether, 1_000 ether, 250_000 ether), 2469120522785217455877);

        vm.expectRevert(SwapQuoter.InsufficientInputAmount.selector);
        quoter.getAmountOut(0, 100 ether, 100 ether);
    }

    function testGetAmountInRoundsUp() public {
        assertEq(quoter.getAmountIn(1 ether, 100 ether, 100 ether), 1012632591579960002);
        assertEq(quoter.getAmountIn(500 ether, 1_000 ether, 250_000 ether), 2009030592513347497);

        vm.expectRevert(SwapQuoter.InsufficientOutputAmount.selector);
        quoter.getAmountIn(0, 100 ether, 100 ether);

        // You cannot buy the whole reserve.
        vm.expectRevert(SwapQuoter.InsufficientLiquidity.selector);
        quoter.getAmountIn(100 ether, 100 ether, 100 ether);
    }

    function testGetAmountsOutChainsTwoHops() public {
        // BNB -> CAKE (50 / 20,000), then CAKE -> BUSD (40,000 / 80).
        uint256[] memory reservesIn = new uint256[](2);
        uint256[] memory reservesOut = new uint256[](2);
        reservesIn[0] = 50 ether;
        reservesOut[0] = 20_000 ether;
        reservesIn[1] = 40_000 ether;
        reservesOut[1] = 80 ether;

        uint256[] memory amounts = quoter.getAmountsOut(1 ether, reservesIn, reservesOut);
        assertEq(amounts.length, 3);
        assertEq(amounts[0], 1 ether);
        assertEq(amounts[1], 391195646845433599686);
        assertEq(amounts[2], 772895379836915001);
    }
}
