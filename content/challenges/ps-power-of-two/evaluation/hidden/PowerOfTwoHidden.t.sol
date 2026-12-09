// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PowerOfTwo.sol";

contract PowerOfTwoHiddenTest is Test {
    function testHiddenLargePower() public {
        PowerOfTwo c = new PowerOfTwo();
        assertTrue(c.isPowerOfTwo(1024));
        assertTrue(c.isPowerOfTwo(2 ** 200));
    }

    function testHiddenNeighbours() public {
        PowerOfTwo c = new PowerOfTwo();
        assertFalse(c.isPowerOfTwo(3));
        assertFalse(c.isPowerOfTwo(1023));
        assertFalse(c.isPowerOfTwo(1025));
        assertFalse(c.isPowerOfTwo(12));
    }
}
