// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EtherVaultDeposit {
    uint256 public immutable minDeposit;
    uint256 public totalDeposited;
    mapping(address => uint256) public deposits;

    event Deposited(address indexed sender, uint256 amount);

    constructor(uint256 _minDeposit) {
        minDeposit = _minDeposit;
    }

    function deposit() external payable {
        require(msg.value >= minDeposit, "Below minimum deposit");
        deposits[msg.sender] += msg.value;
        totalDeposited += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function contractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
