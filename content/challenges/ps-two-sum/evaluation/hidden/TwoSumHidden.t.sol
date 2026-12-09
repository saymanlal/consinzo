// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/TwoSum.sol";

contract TwoSumHiddenTest is Test {
    function testHiddenPairAtEnd() public {
        TwoSum c = new TwoSum();
        uint256[] memory a = new uint256[](3);
        a[0] = 3;
        a[1] = 2;
        a[2] = 4;
        (uint256 i, uint256 j) = c.twoSum(a, 6);
        assertEq(i, 1);
        assertEq(j, 2);
    }

    function testHiddenSameValueTwice() public {
        TwoSum c = new TwoSum();
        uint256[] memory a = new uint256[](2);
        a[0] = 3;
        a[1] = 3;
        (uint256 i, uint256 j) = c.twoSum(a, 6);
        assertEq(i, 0);
        assertEq(j, 1);
    }

    function testHiddenElementNotUsedTwice() public {
        TwoSum c = new TwoSum();
        uint256[] memory a = new uint256[](3);
        a[0] = 5;
        a[1] = 1;
        a[2] = 8;
        vm.expectRevert(TwoSum.NoSolution.selector);
        c.twoSum(a, 10);
        uint256[] memory e = new uint256[](0);
        vm.expectRevert(TwoSum.NoSolution.selector);
        c.twoSum(e, 0);
    }
}
