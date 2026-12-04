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
        require(id > 0, "Invalid ID");
        require(bytes(name).length > 0, "Empty name");
        require(grade <= 100, "Max grade 100");
        require(records[id].id == 0, "Duplicate ID");
        records[id] = Student({ id: id, name: name, grade: grade, graduated: false });
    }

    function markGraduated(uint256 id) external {
        require(records[id].id != 0, "Not found");
        records[id].graduated = true;
    }

    function getStudent(uint256 id) external view returns (Student memory) {
        require(records[id].id != 0, "Not found");
        return records[id];
    }
}
