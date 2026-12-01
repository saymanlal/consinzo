// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract SimpleCalculator {
    error DivisionByZero();
    error Underflow(uint256 a, uint256 b);

    function add(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: return a + b
        return 0;
    }

    function sub(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: revert with Underflow(a, b) if b > a, else return a - b
        return 0;
    }

    function mul(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: return a * b
        return 0;
    }

    function div(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: revert with DivisionByZero() if b == 0, else return a / b
        return 0;
    }
}
