// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SortArray.sol";

contract SortArrayHiddenTest is Test {
    function testHiddenReversedInput() public {
        SortArray c = new SortArray();
        uint256[] memory a = new uint256[](5);
        a[0] = 9;
        a[1] = 7;
        a[2] = 5;
        a[3] = 3;
        a[4] = 1;
        uint256[] memory r = c.sort(a);
        assertEq(r.length, 5);
        assertEq(r[0], 1);
        assertEq(r[1], 3);
        assertEq(r[2], 5);
        assertEq(r[3], 7);
        assertEq(r[4], 9);
    }

    function testHiddenAlreadySortedAndEmpty() public {
        SortArray c = new SortArray();
        uint256[] memory a = new uint256[](4);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        a[3] = 4;
        uint256[] memory r = c.sort(a);
        assertEq(r[0], 1);
        assertEq(r[3], 4);
        uint256[] memory e = new uint256[](0);
        assertEq(c.sort(e).length, 0);
    }

    function testHiddenMixedWithZeroAndRepeats() public {
        SortArray c = new SortArray();
        uint256[] memory a = new uint256[](6);
        a[0] = 4;
        a[1] = 0;
        a[2] = 4;
        a[3] = 100;
        a[4] = 2;
        a[5] = 0;
        uint256[] memory r = c.sort(a);
        assertEq(r[0], 0);
        assertEq(r[1], 0);
        assertEq(r[2], 2);
        assertEq(r[3], 4);
        assertEq(r[4], 4);
        assertEq(r[5], 100);
    }
}
