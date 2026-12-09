// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/TwoSum.sol";

contract TwoSumTest is Test {
    function testFindsPair() public {
        TwoSum c = new TwoSum();
        uint256[] memory a = new uint256[](4);
        a[0] = 2;
        a[1] = 7;
        a[2] = 11;
        a[3] = 15;
        (uint256 i, uint256 j) = c.twoSum(a, 9);
        assertEq(i, 0);
        assertEq(j, 1);
    }

    function testNoPairReverts() public {
        TwoSum c = new TwoSum();
        uint256[] memory a = new uint256[](2);
        a[0] = 1;
        a[1] = 2;
        vm.expectRevert(TwoSum.NoSolution.selector);
        c.twoSum(a, 10);
    }
}
