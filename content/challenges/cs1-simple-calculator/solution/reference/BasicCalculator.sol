// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BasicCalculator {
    function add(uint256 a, uint256 b) external pure returns (uint256) {
        return a + b;
    }

    function sub(uint256 a, uint256 b) external pure returns (uint256) {
        require(a >= b, "Underflow");
        return a - b;
    }

    function mul(uint256 a, uint256 b) external pure returns (uint256) {
        return a * b;
    }

    function div(uint256 a, uint256 b) external pure returns (uint256) {
        require(b > 0, "Divide by zero");
        return a / b;
    }
}
