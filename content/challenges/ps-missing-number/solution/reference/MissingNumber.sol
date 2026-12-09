// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MissingNumber {
    function missingNumber(uint256[] memory nums) public pure returns (uint256) {
        uint256 n = nums.length;
        uint256 expected = (n * (n + 1)) / 2;
        uint256 actual = 0;
        for (uint256 i = 0; i < n; i++) {
            actual += nums[i];
        }
        return expected - actual;
    }
}
