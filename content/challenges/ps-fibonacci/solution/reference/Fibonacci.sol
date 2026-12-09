// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Fibonacci {
    function fib(uint256 n) public pure returns (uint256) {
        uint256 a = 0;
        uint256 b = 1;
        for (uint256 i = 0; i < n; i++) {
            (a, b) = (b, a + b);
        }
        return a;
    }
}
