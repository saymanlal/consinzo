// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AttendanceManager {
    mapping(uint256 => mapping(address => bool)) public attended;
    mapping(uint256 => uint256) public sessionCount;

    function markPresent(uint256 sessionId) external {
        // TODO: reject sessionId == 0 or already marked, set attended and increment sessionCount
        revert("NOT_IMPLEMENTED");
    }
}
