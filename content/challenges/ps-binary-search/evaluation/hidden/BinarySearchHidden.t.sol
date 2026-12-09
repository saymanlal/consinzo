// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/BinarySearch.sol";

contract BinarySearchHiddenTest is Test {
    function testHiddenFirstAndLast() public {
        BinarySearch c = new BinarySearch();
        uint256[] memory a = new uint256[](5);
        a[0] = 2;
        a[1] = 4;
        a[2] = 6;
        a[3] = 8;
        a[4] = 10;
        assertEq(c.search(a, 2), int256(0));
        assertEq(c.search(a, 10), int256(4));
    }

    function testHiddenOutOfRangeAndEmpty() public {
        BinarySearch c = new BinarySearch();
        uint256[] memory a = new uint256[](5);
        a[0] = 2;
        a[1] = 4;
        a[2] = 6;
        a[3] = 8;
        a[4] = 10;
        assertEq(c.search(a, 1), int256(-1));
        assertEq(c.search(a, 11), int256(-1));
        uint256[] memory e = new uint256[](0);
        assertEq(c.search(e, 3), int256(-1));
    }

    function testHiddenSingleElement() public {
        BinarySearch c = new BinarySearch();
        uint256[] memory a = new uint256[](1);
        a[0] = 9;
        assertEq(c.search(a, 9), int256(0));
        assertEq(c.search(a, 8), int256(-1));
    }
}
