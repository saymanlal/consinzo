// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArraySum.sol";

contract ArraySumTest is Test {
    function testSumsThreeNumbers() public {
        ArraySum c = new ArraySum();
        uint256[] memory a = new uint256[](3);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        assertEq(c.sum(a), 6);
    }

    function testEmptyArrayIsZero() public {
        ArraySum c = new ArraySum();
        uint256[] memory a = new uint256[](0);
        assertEq(c.sum(a), 0);
    }
}
