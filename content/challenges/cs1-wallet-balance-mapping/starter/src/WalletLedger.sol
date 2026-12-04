// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WalletLedger {
    mapping(address => uint256) public balances;

    function credit(address user, uint256 amount) external {
        // TODO: validate user != address(0) & amount > 0, credit balance
        revert("NOT_IMPLEMENTED");
    }

    function transferBalance(address to, uint256 amount) external {
        // TODO: move amount from msg.sender to recipient with checks
        revert("NOT_IMPLEMENTED");
    }
}
