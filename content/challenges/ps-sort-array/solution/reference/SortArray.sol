// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SortArray {
    function sort(uint256[] memory nums) public pure returns (uint256[] memory) {
        uint256 n = nums.length;
        for (uint256 i = 1; i < n; i++) {
            uint256 value = nums[i];
            uint256 j = i;
            while (j > 0 && nums[j - 1] > value) {
                nums[j] = nums[j - 1];
                j--;
            }
            nums[j] = value;
        }
        return nums;
    }
}
