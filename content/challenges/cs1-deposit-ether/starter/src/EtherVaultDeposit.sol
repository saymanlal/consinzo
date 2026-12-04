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
        // TODO: check msg.value >= minDeposit, update state and emit
        revert("NOT_IMPLEMENTED");
    }

    function contractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
