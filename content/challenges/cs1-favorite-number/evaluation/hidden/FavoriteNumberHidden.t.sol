// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/FavoriteNumber.sol";

contract FavoriteNumberHiddenTest is Test {
    function testHiddenIsolationBetweenUsers() public {
        FavoriteNumber fav = new FavoriteNumber();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        vm.prank(alice);
        fav.setFavorite(11);
        vm.prank(bob);
        fav.setFavorite(99);
        assertEq(fav.getFavorite(alice), 11);
        assertEq(fav.getFavorite(bob), 99);
        assertEq(fav.getFavorite(address(0xCAFE)), 0);
    }
}
