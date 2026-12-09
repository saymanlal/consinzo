// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PalindromeNumber {
    function isPalindrome(uint256 n) public pure returns (bool) {
        uint256 reversed = 0;
        for (uint256 t = n; t != 0; t /= 10) {
            reversed = reversed * 10 + (t % 10);
        }
        return reversed == n;
    }
}
