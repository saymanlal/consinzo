// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ArcadeCounter.sol";

contract ArcadeCounterTest is Test {
    ArcadeCounter internal arcade;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        arcade = new ArcadeCounter();
    }

    function testTotalStartsAtZeroAndRisesByOne() public {
        assertEq(arcade.totalPlays(), 0);
        arcade.play();
        assertEq(arcade.totalPlays(), 1);
        arcade.play();
        assertEq(arcade.totalPlays(), 2);
    }

    function testPlaysAreTrackedPerPlayer() public {
        vm.prank(alice);
        arcade.play();
        vm.prank(alice);
        arcade.play();
        vm.prank(bob);
        arcade.play();
        assertEq(arcade.playsOf(alice), 2);
        assertEq(arcade.playsOf(bob), 1);
    }

    function testGetPlaysIsZeroForNewcomer() public {
        vm.prank(alice);
        arcade.play();
        assertEq(arcade.getPlays(alice), 1);
        assertEq(arcade.getPlays(address(0xDEAD)), 0);
    }

    function testTwoPlayersBothAddToTotal() public {
        vm.prank(alice);
        arcade.play();
        vm.prank(bob);
        arcade.play();
        assertEq(arcade.totalPlays(), 2);
    }
}
