// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EmployeeDirectory {
    struct Employee {
        string role;
        uint256 salary;
        bool active;
    }

    address public admin;
    mapping(address => Employee) public employees;
    uint256 public activeCount;

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    function onboard(address emp, string calldata role, uint256 salary) external onlyAdmin {
        require(emp != address(0) && bytes(role).length > 0 && salary > 0, "Invalid");
        require(!employees[emp].active, "Already active");
        employees[emp] = Employee({ role: role, salary: salary, active: true });
        activeCount += 1;
    }

    function updateSalary(address emp, uint256 newSalary) external onlyAdmin {
        require(employees[emp].active && newSalary > 0, "Invalid update");
        employees[emp].salary = newSalary;
    }

    function offboard(address emp) external onlyAdmin {
        require(employees[emp].active, "Not active");
        employees[emp].active = false;
        activeCount -= 1;
    }
}
