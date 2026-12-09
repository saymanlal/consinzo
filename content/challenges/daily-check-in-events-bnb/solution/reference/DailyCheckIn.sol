// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title DailyCheckIn
/// @notice Low-fee engagement contract: streaks, last check-in time and an event per check-in.
contract DailyCheckIn {
    event CheckedIn(address indexed user, uint256 streak, uint256 timestamp);

    mapping(address => uint256) public streakOf;
    mapping(address => uint256) public lastCheckIn;

    function checkIn() external {
        uint256 newStreak = streakOf[msg.sender] + 1;
        streakOf[msg.sender] = newStreak;
        lastCheckIn[msg.sender] = block.timestamp;
        emit CheckedIn(msg.sender, newStreak, block.timestamp);
    }
}
