// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ArcadeCounter.sol";

contract ArcadeCounterHiddenTest is Test {
    function testHiddenManyPlaysCountExactly() public {
        ArcadeCounter arcade = new ArcadeCounter();
        address carol = address(0xCA201);
        for (uint256 i = 0; i < 25; i++) {
            vm.prank(carol);
            arcade.play();
        }
        assertEq(arcade.totalPlays(), 25);
        assertEq(arcade.getPlays(carol), 25);
        assertEq(arcade.getPlays(address(this)), 0);
    }

    function testHiddenGetPlaysMatchesPlaysOfAndSumsToTotal() public {
        ArcadeCounter arcade = new ArcadeCounter();
        address p1 = address(0x101);
        address p2 = address(0x102);
        address p3 = address(0x103);
        vm.prank(p1);
        arcade.play();
        vm.prank(p2);
        arcade.play();
        vm.prank(p2);
        arcade.play();
        vm.prank(p3);
        arcade.play();
        vm.prank(p3);
        arcade.play();
        vm.prank(p3);
        arcade.play();
        assertEq(arcade.getPlays(p1), arcade.playsOf(p1));
        assertEq(arcade.getPlays(p2), 2);
        assertEq(arcade.getPlays(p3), 3);
        assertEq(arcade.getPlays(p1) + arcade.getPlays(p2) + arcade.getPlays(p3), arcade.totalPlays());
    }
}
