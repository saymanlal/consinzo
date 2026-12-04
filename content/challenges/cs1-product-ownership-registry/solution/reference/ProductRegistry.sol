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
        require(serial != bytes32(0) && bytes(model).length > 0 && initialOwner != address(0), "Invalid");
        require(!items[serial].registered, "Already registered");
        items[serial] = Item({
            model: model,
            manufacturer: msg.sender,
            currentOwner: initialOwner,
            transferCount: 0,
            registered: true
        });
    }

    function transferOwnership(bytes32 serial, address newOwner) external {
        Item storage item = items[serial];
        require(item.registered, "Missing");
        require(msg.sender == item.currentOwner, "Not owner");
        require(newOwner != address(0) && newOwner != item.currentOwner, "Bad recipient");
        item.currentOwner = newOwner;
        item.transferCount += 1;
    }
}
