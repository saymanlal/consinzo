// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PalindromeNumber.sol";

contract PalindromeNumberHiddenTest is Test {
    function testHiddenSingleDigitAndZero() public {
        PalindromeNumber c = new PalindromeNumber();
        assertTrue(c.isPalindrome(0));
        assertTrue(c.isPalindrome(7));
    }

    function testHiddenTrailingZeroAndEvenLength() public {
        PalindromeNumber c = new PalindromeNumber();
        assertFalse(c.isPalindrome(10));
        assertTrue(c.isPalindrome(1221));
        assertFalse(c.isPalindrome(1231));
        assertTrue(c.isPalindrome(1234321));
    }
}
