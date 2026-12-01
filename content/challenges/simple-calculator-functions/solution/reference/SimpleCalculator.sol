// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract SimpleCalculator {
    error DivisionByZero();
    error Underflow(uint256 a, uint256 b);

    function add(uint256 a, uint256 b) external pure returns (uint256) {
        return a + b;
    }

    function sub(uint256 a, uint256 b) external pure returns (uint256) {
        if (b > a) revert Underflow(a, b);
        return a - b;
    }

    function mul(uint256 a, uint256 b) external pure returns (uint256) {
        return a * b;
    }

    function div(uint256 a, uint256 b) external pure returns (uint256) {
        if (b == 0) revert DivisionByZero();
        return a / b;
    }
}
