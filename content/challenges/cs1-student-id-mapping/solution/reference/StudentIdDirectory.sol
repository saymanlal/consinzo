// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentIdDirectory {
    mapping(uint256 => string) private students;
    uint256 public totalStudents;

    function register(uint256 rollId, string calldata name) external {
        require(rollId > 0, "Invalid ID");
        require(bytes(name).length > 0, "Empty name");
        require(bytes(students[rollId]).length == 0, "Already exists");
        students[rollId] = name;
        totalStudents += 1;
    }

    function getStudentName(uint256 rollId) external view returns (string memory) {
        require(bytes(students[rollId]).length > 0, "Not found");
        return students[rollId];
    }
}
