// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ExpenseTracker {
    struct Expense {
        string title;
        string category;
        uint256 amount;
        uint256 timestamp;
    }

    mapping(address => Expense[]) private expenses;
    mapping(address => uint256) public totalSpent;
    mapping(address => mapping(string => uint256)) public categorySpent;

    function addExpense(string calldata title, string calldata category, uint256 amount) external {
        // TODO: validate non-empty strings & amount > 0, push struct & update totals
        revert("NOT_IMPLEMENTED");
    }

    function getExpenses(address user) external view returns (Expense[] memory) {
        return expenses[user];
    }
}
