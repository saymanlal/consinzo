// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ArraySum {
    function sum(uint256[] memory nums) public pure returns (uint256 total) {
        for (uint256 i = 0; i < nums.length; i++) {
            total += nums[i];
        }
    }
}
