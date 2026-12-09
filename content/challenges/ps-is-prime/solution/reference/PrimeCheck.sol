// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PrimeCheck {
    function isPrime(uint256 n) public pure returns (bool) {
        if (n < 2) return false;
        for (uint256 d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }
}
