// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ArraySearch {
    uint256[] private values;

    function addValue(uint256 v) external {
        // TODO: push v
        revert("NOT_IMPLEMENTED");
    }

    function at(uint256 index) external view returns (uint256) {
        // TODO: bounds check and return element
        revert("NOT_IMPLEMENTED");
    }

    function contains(uint256 target) external view returns (bool) {
        // TODO: return true if target exists
        return false;
    }

    function maxValue() external view returns (uint256) {
        // TODO: revert if empty, else return maximum value
        revert("NOT_IMPLEMENTED");
    }
}
