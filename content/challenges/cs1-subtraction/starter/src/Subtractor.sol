// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Subtractor {
    function safeSub(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: revert if b > a, otherwise return a - b
        revert("NOT_IMPLEMENTED");
    }

    function absDiff(uint256 a, uint256 b) external pure returns (uint256) {
        // TODO: return |a - b|
        return 0;
    }
}
