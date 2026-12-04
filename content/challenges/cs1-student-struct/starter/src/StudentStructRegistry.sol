// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentStructRegistry {
    struct Student {
        uint256 id;
        string name;
        uint256 grade;
        bool graduated;
    }

    mapping(uint256 => Student) private records;

    function addStudent(uint256 id, string calldata name, uint256 grade) external {
        // TODO: validate id > 0, non-empty name, grade <= 100, non-duplicate, save struct
        revert("NOT_IMPLEMENTED");
    }

    function markGraduated(uint256 id) external {
        // TODO: ensure exists and mark graduated = true
        revert("NOT_IMPLEMENTED");
    }

    function getStudent(uint256 id) external view returns (Student memory) {
        // TODO: ensure exists and return Student memory copy
        revert("NOT_IMPLEMENTED");
    }
}
