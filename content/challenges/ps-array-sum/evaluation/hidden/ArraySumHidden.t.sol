// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArraySum.sol";

contract ArraySumHiddenTest is Test {
    function testHiddenSingleAndLarge() public {
        ArraySum c = new ArraySum();
        uint256[] memory a = new uint256[](1);
        a[0] = 42;
        assertEq(c.sum(a), 42);
        uint256[] memory b = new uint256[](4);
        b[0] = 1000000;
        b[1] = 2000000;
        b[2] = 3000000;
        b[3] = 4000000;
        assertEq(c.sum(b), 10000000);
    }

    function testHiddenZerosAndRepeats() public {
        ArraySum c = new ArraySum();
        uint256[] memory a = new uint256[](5);
        a[0] = 0;
        a[1] = 0;
        a[2] = 7;
        a[3] = 7;
        a[4] = 0;
        assertEq(c.sum(a), 14);
    }
}
