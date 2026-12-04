// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ParityChecker {
    function isEven(uint256 n) external pure returns (bool) {
        return n % 2 == 0;
    }

    function parityLabel(uint256 n) external pure returns (string memory) {
        return n % 2 == 0 ? "even" : "odd";
    }
}
