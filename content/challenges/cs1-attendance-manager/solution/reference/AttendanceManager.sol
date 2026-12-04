// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AttendanceManager {
    mapping(uint256 => mapping(address => bool)) public attended;
    mapping(uint256 => uint256) public sessionCount;

    function markPresent(uint256 sessionId) external {
        require(sessionId > 0, "Invalid session");
        require(!attended[sessionId][msg.sender], "Already marked");
        attended[sessionId][msg.sender] = true;
        sessionCount[sessionId] += 1;
    }
}
