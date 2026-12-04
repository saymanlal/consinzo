// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DynamicQueue {
    uint256[] private items;

    function pushItem(uint256 value) external {
        // TODO: append value to items
        revert("NOT_IMPLEMENTED");
    }

    function popLast() external {
        // TODO: require non-empty items and pop last
        revert("NOT_IMPLEMENTED");
    }

    function count() external view returns (uint256) {
        return 0;
    }

    function getAll() external view returns (uint256[] memory) {
        return new uint256[](0);
    }
}
