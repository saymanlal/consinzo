// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title DailyCheckIn
/// @notice Low-fee engagement contract: streaks, last check-in time and an event per check-in.
contract DailyCheckIn {
    event CheckedIn(address indexed user, uint256 streak, uint256 timestamp);

    mapping(address => uint256) public streakOf;
    mapping(address => uint256) public lastCheckIn;

    function checkIn() external {
        // TODO: add one to the caller's streak
        // TODO: store the current block timestamp for the caller
        // TODO: emit CheckedIn with the caller, the new streak and the timestamp
    }
}
