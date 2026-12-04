// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DynamicQueue {
    uint256[] private items;

    function pushItem(uint256 value) external {
        items.push(value);
    }

    function popLast() external {
        require(items.length > 0, "Empty");
        items.pop();
    }

    function count() external view returns (uint256) {
        return items.length;
    }

    function getAll() external view returns (uint256[] memory) {
        return items;
    }
}
