// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ScoreValidator {
    mapping(address => uint256) public scores;

    function recordScore(address student, uint256 points) external {
        require(student != address(0), "Zero address");
        require(points >= 1 && points <= 100, "Out of range");
        scores[student] += points;
    }
}
