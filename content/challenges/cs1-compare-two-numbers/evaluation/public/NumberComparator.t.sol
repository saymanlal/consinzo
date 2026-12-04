// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NumberComparator.sol";

contract NumberComparatorTest is Test {
    function testCompare() public {
        NumberComparator cmp = new NumberComparator();
        assertEq(cmp.maxOf(4, 12), 12);
        assertEq(cmp.compare(12, 4), int256(1));
        assertEq(cmp.compare(4, 12), int256(-1));
        assertEq(cmp.compare(5, 5), int256(0));
    }
}
