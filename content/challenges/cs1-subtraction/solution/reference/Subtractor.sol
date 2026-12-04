// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Subtractor {
    function safeSub(uint256 a, uint256 b) external pure returns (uint256) {
        require(a >= b, "Underflow");
        return a - b;
    }

    function absDiff(uint256 a, uint256 b) external pure returns (uint256) {
        return a >= b ? a - b : b - a;
    }
}
