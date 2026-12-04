// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ArraySearch {
    uint256[] private values;

    function addValue(uint256 v) external {
        values.push(v);
    }

    function at(uint256 index) external view returns (uint256) {
        require(index < values.length, "Out of bounds");
        return values[index];
    }

    function contains(uint256 target) external view returns (bool) {
        for (uint256 i = 0; i < values.length; i++) {
            if (values[i] == target) return true;
        }
        return false;
    }

    function maxValue() external view returns (uint256) {
        require(values.length > 0, "Empty");
        uint256 top = values[0];
        for (uint256 i = 1; i < values.length; i++) {
            if (values[i] > top) top = values[i];
        }
        return top;
    }
}
