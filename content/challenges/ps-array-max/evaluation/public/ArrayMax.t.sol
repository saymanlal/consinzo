// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArrayMax.sol";

contract ArrayMaxTest is Test {
    function testFindsLargest() public {
        ArrayMax c = new ArrayMax();
        uint256[] memory a = new uint256[](3);
        a[0] = 3;
        a[1] = 9;
        a[2] = 2;
        assertEq(c.max(a), 9);
    }

    function testEmptyArrayReverts() public {
        ArrayMax c = new ArrayMax();
        uint256[] memory a = new uint256[](0);
        vm.expectRevert(ArrayMax.EmptyArray.selector);
        c.max(a);
    }
}
