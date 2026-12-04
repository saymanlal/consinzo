// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/FavoriteNumber.sol";

contract FavoriteNumberTest is Test {
    function testPerUserFavorite() public {
        FavoriteNumber fav = new FavoriteNumber();
        address alice = address(0xA11CE);
        vm.prank(alice);
        fav.setFavorite(77);
        assertEq(fav.getFavorite(alice), 77);
    }
}
