// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentIdDirectory {
    mapping(uint256 => string) private students;
    uint256 public totalStudents;

    function register(uint256 rollId, string calldata name) external {
        // TODO: require rollId > 0, non-empty name, and not already registered
        revert("NOT_IMPLEMENTED");
    }

    function getStudentName(uint256 rollId) external view returns (string memory) {
        // TODO: revert if unregistered, else return name
        revert("NOT_IMPLEMENTED");
    }
}
