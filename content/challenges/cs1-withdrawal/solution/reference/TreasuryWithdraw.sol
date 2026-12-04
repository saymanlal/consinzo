// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TreasuryWithdraw {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        require(msg.value > 0, "Zero");
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        require(amount > 0 && balances[msg.sender] >= amount, "Insufficient");
        balances[msg.sender] -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Transfer failed");
    }

    function withdrawAll() external {
        uint256 bal = balances[msg.sender];
        require(bal > 0, "Nothing to withdraw");
        balances[msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: bal}("");
        require(ok, "Transfer failed");
    }
}
