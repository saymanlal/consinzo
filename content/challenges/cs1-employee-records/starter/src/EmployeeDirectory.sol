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

    function onboard(address emp, string calldata role, uint256 salary) external {
        // TODO: only admin; require emp != address(0), non-empty role, salary > 0, not active
        revert("NOT_IMPLEMENTED");
    }

    function updateSalary(address emp, uint256 newSalary) external {
        // TODO: only admin; require active employee & newSalary > 0
        revert("NOT_IMPLEMENTED");
    }

    function offboard(address emp) external {
        // TODO: only admin; mark active = false and decrement activeCount
        revert("NOT_IMPLEMENTED");
    }
}
