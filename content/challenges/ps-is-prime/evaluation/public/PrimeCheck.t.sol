// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PrimeCheck.sol";

contract PrimeCheckTest is Test {
    function testSmallPrimes() public {
        PrimeCheck c = new PrimeCheck();
        assertTrue(c.isPrime(2));
        assertTrue(c.isPrime(7));
    }

    function testNotPrime() public {
        PrimeCheck c = new PrimeCheck();
        assertFalse(c.isPrime(9));
        assertFalse(c.isPrime(1));
    }
}
