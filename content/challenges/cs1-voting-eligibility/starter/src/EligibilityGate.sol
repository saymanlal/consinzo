// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EligibilityGate {
    mapping(address => bool) public registered;
    mapping(address => bool) public suspended;

    function registerVoter(address voter) external {
        // TODO: mark registered[voter] = true (reject address(0))
        revert("NOT_IMPLEMENTED");
    }

    function setSuspended(address voter, bool status) external {
        // TODO: set suspended status
        revert("NOT_IMPLEMENTED");
    }

    function canVote(address voter, uint256 age) external view returns (bool) {
        // TODO: true iff age >= 18 && registered && !suspended
        return false;
    }
}
