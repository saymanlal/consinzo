// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EligibilityGate {
    mapping(address => bool) public registered;
    mapping(address => bool) public suspended;

    function registerVoter(address voter) external {
        require(voter != address(0), "Zero address");
        registered[voter] = true;
    }

    function setSuspended(address voter, bool status) external {
        require(voter != address(0), "Zero address");
        suspended[voter] = status;
    }

    function canVote(address voter, uint256 age) external view returns (bool) {
        return age >= 18 && registered[voter] && !suspended[voter];
    }
}
