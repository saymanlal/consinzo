// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ContainsDuplicate {
    function hasDuplicate(uint256[] memory nums) public pure returns (bool) {
        for (uint256 i = 0; i < nums.length; i++) {
            for (uint256 j = i + 1; j < nums.length; j++) {
                if (nums[i] == nums[j]) return true;
            }
        }
        return false;
    }
}
