// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PowerOfTwo {
    function isPowerOfTwo(uint256 n) public pure returns (bool) {
        return n != 0 && (n & (n - 1)) == 0;
    }
}
