// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NameRegistry {
    string private storedName;

    constructor(string memory initialName) {
        require(bytes(initialName).length > 0, "Empty name");
        storedName = initialName;
    }

    function setName(string calldata newName) external {
        require(bytes(newName).length > 0, "Empty name");
        storedName = newName;
    }

    function getName() external view returns (string memory) {
        return storedName;
    }
}
