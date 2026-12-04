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
        require(bytes(title).length > 0 && bytes(category).length > 0 && amount > 0, "Invalid expense");
        expenses[msg.sender].push(Expense({
            title: title,
            category: category,
            amount: amount,
            timestamp: block.timestamp
        }));
        totalSpent[msg.sender] += amount;
        categorySpent[msg.sender][category] += amount;
    }

    function getExpenses(address user) external view returns (Expense[] memory) {
        return expenses[user];
    }
}
