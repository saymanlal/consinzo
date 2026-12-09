// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PowerOfTwo.sol";

contract PowerOfTwoTest is Test {
    function testPowers() public {
        PowerOfTwo c = new PowerOfTwo();
        assertTrue(c.isPowerOfTwo(1));
        assertTrue(c.isPowerOfTwo(8));
    }

    function testNotPowers() public {
        PowerOfTwo c = new PowerOfTwo();
        assertFalse(c.isPowerOfTwo(6));
        assertFalse(c.isPowerOfTwo(0));
    }
}
