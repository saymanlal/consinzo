// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SortArray.sol";

contract SortArrayTest is Test {
    function testSortsThree() public {
        SortArray c = new SortArray();
        uint256[] memory a = new uint256[](3);
        a[0] = 3;
        a[1] = 1;
        a[2] = 2;
        uint256[] memory r = c.sort(a);
        assertEq(r.length, 3);
        assertEq(r[0], 1);
        assertEq(r[1], 2);
        assertEq(r[2], 3);
    }

    function testKeepsRepeats() public {
        SortArray c = new SortArray();
        uint256[] memory a = new uint256[](3);
        a[0] = 2;
        a[1] = 2;
        a[2] = 1;
        uint256[] memory r = c.sort(a);
        assertEq(r[0], 1);
        assertEq(r[1], 2);
        assertEq(r[2], 2);
    }
}
