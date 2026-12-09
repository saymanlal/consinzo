// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Factorial {
    function factorial(uint256 n) public pure returns (uint256 result) {
        result = 1;
        for (uint256 i = 2; i <= n; i++) {
            result *= i;
        }
    }
}
