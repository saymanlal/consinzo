// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PrimeCheck.sol";

contract PrimeCheckHiddenTest is Test {
    function testHiddenZeroAndSquares() public {
        PrimeCheck c = new PrimeCheck();
        assertFalse(c.isPrime(0));
        assertFalse(c.isPrime(4));
        assertFalse(c.isPrime(49));
        assertFalse(c.isPrime(121));
    }

    function testHiddenLargerPrimes() public {
        PrimeCheck c = new PrimeCheck();
        assertTrue(c.isPrime(3));
        assertTrue(c.isPrime(97));
        assertTrue(c.isPrime(7919));
        assertFalse(c.isPrime(7917));
    }
}
