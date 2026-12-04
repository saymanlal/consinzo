// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SimpleBank {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        // TODO: require msg.value > 0 and credit balances[msg.sender]
        revert("NOT_IMPLEMENTED");
    }

    function withdraw(uint256 amount) external {
        // TODO: validate amount > 0 & sufficient balance, debit BEFORE sending ETH
        revert("NOT_IMPLEMENTED");
    }
}
