// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BasicCalculator {
    function add(uint256 a, uint256 b) external pure returns (uint256) { return 0; }
    function sub(uint256 a, uint256 b) external pure returns (uint256) { revert("NOT_IMPLEMENTED"); }
    function mul(uint256 a, uint256 b) external pure returns (uint256) { return 0; }
    function div(uint256 a, uint256 b) external pure returns (uint256) { revert("NOT_IMPLEMENTED"); }
}
