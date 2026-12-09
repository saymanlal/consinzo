// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Gcd {
    function gcd(uint256 a, uint256 b) public pure returns (uint256) {
        while (b != 0) {
            (a, b) = (b, a % b);
        }
        return a;
    }
}
