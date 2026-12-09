// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BinarySearch {
    function search(uint256[] memory nums, uint256 target) public pure returns (int256) {
        uint256 lo = 0;
        uint256 hi = nums.length;
        while (lo < hi) {
            uint256 mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return int256(mid);
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid;
        }
        return -1;
    }
}
