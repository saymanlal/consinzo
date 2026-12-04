// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract OwnedGreeting {
    address public owner;
    string public message;

    constructor(string memory initialMessage) {
        // TODO: assign owner = msg.sender and save message
    }

    function updateMessage(string calldata nextMessage) external {
        // TODO: restrict to owner and reject empty message
        revert("NOT_IMPLEMENTED");
    }
}
