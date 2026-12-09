// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ReverseArray.sol";

contract ReverseArrayTest is Test {
    function testReversesThree() public {
        ReverseArray c = new ReverseArray();
        uint256[] memory a = new uint256[](3);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        uint256[] memory r = c.reverse(a);
        assertEq(r.length, 3);
        assertEq(r[0], 3);
        assertEq(r[1], 2);
        assertEq(r[2], 1);
    }

    function testEmptyStaysEmpty() public {
        ReverseArray c = new ReverseArray();
        uint256[] memory a = new uint256[](0);
        assertEq(c.reverse(a).length, 0);
    }
}
