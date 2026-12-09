// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/IntegerSqrt.sol";

contract IntegerSqrtHiddenTest is Test {
    function testHiddenSmallValues() public {
        IntegerSqrt c = new IntegerSqrt();
        assertEq(c.sqrt(1), 1);
        assertEq(c.sqrt(2), 1);
        assertEq(c.sqrt(3), 1);
        assertEq(c.sqrt(4), 2);
        assertEq(c.sqrt(8), 2);
    }

    function testHiddenJustBelowAndLarge() public {
        IntegerSqrt c = new IntegerSqrt();
        assertEq(c.sqrt(99), 9);
        assertEq(c.sqrt(100), 10);
        assertEq(c.sqrt(1000000), 1000);
        assertEq(c.sqrt(999999), 999);
    }
}
