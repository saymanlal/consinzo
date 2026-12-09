// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipTotal.sol";

contract TipTotalHiddenTest is Test {
    function testHiddenZeroTipChangesNothing() public {
        TipTotal jar = new TipTotal();
        address carol = address(0xCA201);
        vm.deal(carol, 1 ether);
        vm.prank(carol);
        jar.tip{value: 0.1 ether}();
        vm.prank(carol);
        jar.tip{value: 0}();
        assertEq(jar.totalTips(), 0.1 ether);
        assertEq(jar.tippedBy(carol), 0.1 ether);
        assertEq(jar.balance(), 0.1 ether);
    }

    function testHiddenNonTipperIsZero() public {
        TipTotal jar = new TipTotal();
        jar.tip{value: 1 ether}();
        assertEq(jar.tippedBy(address(this)), 1 ether);
        assertEq(jar.tippedBy(address(0xDEAD)), 0);
    }

    function testHiddenBalanceReadsRealEth() public {
        TipTotal jar = new TipTotal();
        jar.tip{value: 2 ether}();
        // ETH can also arrive without calling tip(); balance() must report what is really held.
        vm.deal(address(jar), 5 ether);
        assertEq(jar.balance(), 5 ether);
        assertEq(jar.totalTips(), 2 ether);
    }
}
