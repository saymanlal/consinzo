// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NumberComparator.sol";

contract NumberComparatorHiddenTest is Test {
    function testHiddenEqualBounds() public {
        NumberComparator cmp = new NumberComparator();
        assertEq(cmp.maxOf(0, 0), 0);
        assertEq(cmp.maxOf(type(uint256).max, 1), type(uint256).max);
    }
}
