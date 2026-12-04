// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NumberComparator {
    function maxOf(uint256 a, uint256 b) external pure returns (uint256) {
        return a >= b ? a : b;
    }

    function compare(uint256 a, uint256 b) external pure returns (int256) {
        if (a > b) return 1;
        if (a < b) return -1;
        return 0;
    }
}
