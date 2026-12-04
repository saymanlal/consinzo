// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TreasuryWithdraw {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        require(msg.value > 0, "Zero");
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        // TODO: check balance, subtract first, transfer safely via call
        revert("NOT_IMPLEMENTED");
    }

    function withdrawAll() external {
        // TODO: withdraw caller's full balance cleanly
        revert("NOT_IMPLEMENTED");
    }
}
