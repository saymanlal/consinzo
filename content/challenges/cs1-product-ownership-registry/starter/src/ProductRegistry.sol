// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ProductRegistry {
    struct Item {
        string model;
        address manufacturer;
        address currentOwner;
        uint256 transferCount;
        bool registered;
    }

    mapping(bytes32 => Item) public items;

    function registerItem(bytes32 serial, string calldata model, address initialOwner) external {
        // TODO: unique serial, valid args
        revert("NOT_IMPLEMENTED");
    }

    function transferOwnership(bytes32 serial, address newOwner) external {
        // TODO: currentOwner only, newOwner != address(0) & != currentOwner
        revert("NOT_IMPLEMENTED");
    }
}
