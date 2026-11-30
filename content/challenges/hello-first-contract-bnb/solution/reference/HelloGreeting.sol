// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract HelloGreeting {
    string private greeting;

    constructor() {
        greeting = "Hello, Web3!";
    }

    function setGreeting(string calldata newGreeting) external {
        require(bytes(newGreeting).length > 0, "EMPTY_GREETING");
        greeting = newGreeting;
    }

    function getGreeting() external view returns (string memory) {
        return greeting;
    }
}
