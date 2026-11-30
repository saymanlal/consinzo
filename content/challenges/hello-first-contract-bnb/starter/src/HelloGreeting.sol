// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract HelloGreeting {
    string private greeting;

    constructor() {
        greeting = "Hello, Web3!";
    }

    function setGreeting(string calldata newGreeting) external {
        // TODO: Revert if newGreeting is empty, then update greeting
    }

    function getGreeting() external view returns (string memory) {
        return greeting;
    }
}
