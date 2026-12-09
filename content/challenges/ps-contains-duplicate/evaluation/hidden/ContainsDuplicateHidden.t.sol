// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ContainsDuplicate.sol";

contract ContainsDuplicateHiddenTest is Test {
    function testHiddenAdjacentAndLastPair() public {
        ContainsDuplicate c = new ContainsDuplicate();
        uint256[] memory a = new uint256[](2);
        a[0] = 5;
        a[1] = 5;
        assertTrue(c.hasDuplicate(a));
        uint256[] memory b = new uint256[](5);
        b[0] = 9;
        b[1] = 8;
        b[2] = 7;
        b[3] = 6;
        b[4] = 6;
        assertTrue(c.hasDuplicate(b));
    }

    function testHiddenEmptySingleAndZeros() public {
        ContainsDuplicate c = new ContainsDuplicate();
        uint256[] memory e = new uint256[](0);
        assertFalse(c.hasDuplicate(e));
        uint256[] memory a = new uint256[](1);
        a[0] = 4;
        assertFalse(c.hasDuplicate(a));
        uint256[] memory b = new uint256[](3);
        b[0] = 0;
        b[1] = 1;
        b[2] = 0;
        assertTrue(c.hasDuplicate(b));
        uint256[] memory d = new uint256[](5);
        d[0] = 10;
        d[1] = 20;
        d[2] = 30;
        d[3] = 40;
        d[4] = 50;
        assertFalse(c.hasDuplicate(d));
    }
}
