// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ReverseArray.sol";

contract ReverseArrayHiddenTest is Test {
    function testHiddenEvenLength() public {
        ReverseArray c = new ReverseArray();
        uint256[] memory a = new uint256[](4);
        a[0] = 10;
        a[1] = 20;
        a[2] = 30;
        a[3] = 40;
        uint256[] memory r = c.reverse(a);
        assertEq(r.length, 4);
        assertEq(r[0], 40);
        assertEq(r[1], 30);
        assertEq(r[2], 20);
        assertEq(r[3], 10);
    }

    function testHiddenSingle() public {
        ReverseArray c = new ReverseArray();
        uint256[] memory a = new uint256[](1);
        a[0] = 5;
        uint256[] memory r = c.reverse(a);
        assertEq(r.length, 1);
        assertEq(r[0], 5);
    }
}
