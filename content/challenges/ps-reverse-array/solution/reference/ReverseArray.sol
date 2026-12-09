// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ReverseArray {
    function reverse(uint256[] memory nums) public pure returns (uint256[] memory out) {
        uint256 n = nums.length;
        out = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            out[i] = nums[n - 1 - i];
        }
    }
}
