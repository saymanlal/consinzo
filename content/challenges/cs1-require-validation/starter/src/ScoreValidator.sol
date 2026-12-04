// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ScoreValidator {
    mapping(address => uint256) public scores;

    function recordScore(address student, uint256 points) external {
        // TODO: require student != address(0) and 1 <= points <= 100
        revert("NOT_IMPLEMENTED");
    }
}
