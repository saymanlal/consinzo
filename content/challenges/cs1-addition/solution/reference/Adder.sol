// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Adder {
    uint256 public runningTotal;

    function add(uint256 a, uint256 b) external pure returns (uint256) {
        return a + b;
    }

    function addToTotal(uint256 amount) external returns (uint256) {
        runningTotal += amount;
        return runningTotal;
    }
}
