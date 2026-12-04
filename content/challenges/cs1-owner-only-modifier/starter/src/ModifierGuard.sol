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
        // TODO: check owner or revert NotOwner()
        _;
    }

    function setConfig(uint256 nextVal) external onlyOwner {
        // TODO: set configValue
        revert("NOT_IMPLEMENTED");
    }

    function transferOwnership(address nextOwner) external onlyOwner {
        // TODO: reject address(0) and update owner
        revert("NOT_IMPLEMENTED");
    }
}
