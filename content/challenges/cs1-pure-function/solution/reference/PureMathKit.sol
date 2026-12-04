// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PureMathKit {
    function sumUpTo(uint256 n) external pure returns (uint256 total) {
        require(n <= 1000, "Too large");
        for (uint256 i = 1; i <= n; i++) {
            total += i;
        }
    }

    function power(uint256 base, uint256 exp) external pure returns (uint256 result) {
        require(exp <= 16, "Exp too large");
        result = 1;
        for (uint256 i = 0; i < exp; i++) {
            result *= base;
        }
    }
}
