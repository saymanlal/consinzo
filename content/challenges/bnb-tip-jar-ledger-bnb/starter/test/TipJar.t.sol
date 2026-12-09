// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipJar.sol";

contract TipJarTest is Test {
    TipJar internal jar;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        jar = new TipJar();
        vm.deal(alice, 1 ether);
        vm.deal(bob, 1 ether);
    }

    function testTipIncreasesLedgerAndTotal() public {
        vm.prank(alice);
        jar.tip{value: 0.01 ether}();
        assertEq(jar.tipsOf(alice), 0.01 ether);
        assertEq(jar.totalTips(), 0.01 ether);
    }

    function testRepeatedTipsAccumulate() public {
        vm.prank(alice);
        jar.tip{value: 0.01 ether}();
        vm.prank(alice);
        jar.tip{value: 0.02 ether}();
        assertEq(jar.tipsOf(alice), 0.03 ether);
        assertEq(jar.totalTips(), 0.03 ether);
    }

    function testZeroTipRevertsWithNoTip() public {
        vm.prank(alice);
        vm.expectRevert(TipJar.NoTip.selector);
        jar.tip{value: 0}();
        assertEq(jar.tipsOf(alice), 0);
    }

    function testJarBalanceEqualsSumOfTips() public {
        vm.prank(alice);
        jar.tip{value: 0.03 ether}();
        vm.prank(bob);
        jar.tip{value: 0.5 ether}();
        assertEq(jar.jarBalance(), 0.53 ether);
        assertEq(jar.jarBalance(), address(jar).balance);
    }
}
