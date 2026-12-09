// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DigitSum {
    function digitSum(uint256 n) public pure returns (uint256 total) {
        while (n != 0) {
            total += n % 10;
            n /= 10;
        }
    }
}
