// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract IntegerSqrt {
    function sqrt(uint256 n) public pure returns (uint256) {
        if (n < 2) return n;
        uint256 lo = 1;
        uint256 hi = n / 2 + 1;
        while (lo < hi) {
            uint256 mid = lo + (hi - lo + 1) / 2;
            if (mid <= n / mid) lo = mid;
            else hi = mid - 1;
        }
        return lo;
    }
}
