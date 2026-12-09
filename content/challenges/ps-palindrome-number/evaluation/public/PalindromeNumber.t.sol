// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PalindromeNumber.sol";

contract PalindromeNumberTest is Test {
    function testPalindrome() public {
        PalindromeNumber c = new PalindromeNumber();
        assertTrue(c.isPalindrome(121));
    }

    function testNotPalindrome() public {
        PalindromeNumber c = new PalindromeNumber();
        assertFalse(c.isPalindrome(123));
    }
}
