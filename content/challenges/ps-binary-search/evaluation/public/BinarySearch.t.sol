// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/BinarySearch.sol";

contract BinarySearchTest is Test {
    function testFindsMiddle() public {
        BinarySearch c = new BinarySearch();
        uint256[] memory a = new uint256[](4);
        a[0] = 1;
        a[1] = 3;
        a[2] = 5;
        a[3] = 7;
        assertEq(c.search(a, 5), int256(2));
    }

    function testMissingIsMinusOne() public {
        BinarySearch c = new BinarySearch();
        uint256[] memory a = new uint256[](4);
        a[0] = 1;
        a[1] = 3;
        a[2] = 5;
        a[3] = 7;
        assertEq(c.search(a, 4), int256(-1));
    }
}
