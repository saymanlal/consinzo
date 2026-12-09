// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ContainsDuplicate.sol";

contract ContainsDuplicateTest is Test {
    function testHasDuplicate() public {
        ContainsDuplicate c = new ContainsDuplicate();
        uint256[] memory a = new uint256[](4);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        a[3] = 1;
        assertTrue(c.hasDuplicate(a));
    }

    function testAllDifferent() public {
        ContainsDuplicate c = new ContainsDuplicate();
        uint256[] memory a = new uint256[](3);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        assertFalse(c.hasDuplicate(a));
    }
}
