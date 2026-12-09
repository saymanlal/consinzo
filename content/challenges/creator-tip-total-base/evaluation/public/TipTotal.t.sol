// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipTotal.sol";

contract TipTotalTest is Test {
    TipTotal internal jar;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        jar = new TipTotal();
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function testTotalStartsAtZero() public {
        assertEq(jar.totalTips(), 0);
    }

    function testTipIncreasesTotal() public {
        vm.prank(alice);
        jar.tip{value: 1 ether}();
        assertEq(jar.totalTips(), 1 ether);
    }

    function testTippedByTracksEachTipper() public {
        vm.prank(alice);
        jar.tip{value: 1 ether}();
        vm.prank(bob);
        jar.tip{value: 0.5 ether}();
        vm.prank(alice);
        jar.tip{value: 2 ether}();
        assertEq(jar.tippedBy(alice), 3 ether);
        assertEq(jar.tippedBy(bob), 0.5 ether);
        assertEq(jar.totalTips(), 3.5 ether);
    }

    function testBalanceMatchesEthHeld() public {
        vm.prank(alice);
        jar.tip{value: 1 ether}();
        vm.prank(bob);
        jar.tip{value: 0.25 ether}();
        assertEq(jar.balance(), 1.25 ether);
        assertEq(jar.balance(), address(jar).balance);
    }
}
