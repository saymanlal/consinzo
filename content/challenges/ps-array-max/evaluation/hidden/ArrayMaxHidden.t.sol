// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArrayMax.sol";

contract ArrayMaxHiddenTest is Test {
    function testHiddenLargestFirstAndLast() public {
        ArrayMax c = new ArrayMax();
        uint256[] memory a = new uint256[](3);
        a[0] = 50;
        a[1] = 4;
        a[2] = 3;
        assertEq(c.max(a), 50);
        uint256[] memory b = new uint256[](3);
        b[0] = 1;
        b[1] = 2;
        b[2] = 99;
        assertEq(c.max(b), 99);
    }

    function testHiddenAllEqualAndSingle() public {
        ArrayMax c = new ArrayMax();
        uint256[] memory a = new uint256[](3);
        a[0] = 7;
        a[1] = 7;
        a[2] = 7;
        assertEq(c.max(a), 7);
        uint256[] memory b = new uint256[](1);
        b[0] = 0;
        assertEq(c.max(b), 0);
    }
}
