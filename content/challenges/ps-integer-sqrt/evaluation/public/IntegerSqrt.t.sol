// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/IntegerSqrt.sol";

contract IntegerSqrtTest is Test {
    function testPerfectSquares() public {
        IntegerSqrt c = new IntegerSqrt();
        assertEq(c.sqrt(16), 4);
        assertEq(c.sqrt(81), 9);
    }

    function testRoundsDown() public {
        IntegerSqrt c = new IntegerSqrt();
        assertEq(c.sqrt(17), 4);
        assertEq(c.sqrt(0), 0);
    }
}
