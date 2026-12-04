// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WalletLedger {
    mapping(address => uint256) public balances;

    function credit(address user, uint256 amount) external {
        require(user != address(0), "Zero address");
        require(amount > 0, "Zero amount");
        balances[user] += amount;
    }

    function transferBalance(address to, uint256 amount) external {
        require(to != address(0), "Zero recipient");
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        balances[to] += amount;
    }
}
