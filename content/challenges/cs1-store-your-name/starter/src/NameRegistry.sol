// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NameRegistry {
    string private storedName;

    constructor(string memory initialName) {
        // TODO: store initialName
    }

    function setName(string calldata newName) external {
        // TODO: reject empty names and save newName
        revert("NOT_IMPLEMENTED");
    }

    function getName() external view returns (string memory) {
        // TODO: return storedName
        return "";
    }
}
