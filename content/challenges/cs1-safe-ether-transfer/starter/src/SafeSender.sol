// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SafeSender {
    mapping(address => uint256) public balances;
    bool private locked;

    modifier nonReentrant() {
        require(!locked, "Reentrancy");
        locked = true;
        _;
        locked = false;
    }

    function deposit() external payable {
        require(msg.value > 0, "Zero");
        balances[msg.sender] += msg.value;
    }

    function sendTo(address payable recipient, uint256 amount) external nonReentrant {
        // TODO: validate recipient != address(0), amount > 0, sufficient balance; debit first; call recipient
        revert("NOT_IMPLEMENTED");
    }
}
