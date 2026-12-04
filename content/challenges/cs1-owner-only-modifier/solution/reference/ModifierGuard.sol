// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ModifierGuard {
    address public owner;
    uint256 public configValue;

    error NotOwner();
    error ZeroAddress();

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function setConfig(uint256 nextVal) external onlyOwner {
        configValue = nextVal;
    }

    function transferOwnership(address nextOwner) external onlyOwner {
        if (nextOwner == address(0)) revert ZeroAddress();
        owner = nextOwner;
    }
}
