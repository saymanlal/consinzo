// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ArrayMax {
    error EmptyArray();

    function max(uint256[] memory nums) public pure returns (uint256 best) {
        if (nums.length == 0) revert EmptyArray();
        best = nums[0];
        for (uint256 i = 1; i < nums.length; i++) {
            if (nums[i] > best) best = nums[i];
        }
    }
}
