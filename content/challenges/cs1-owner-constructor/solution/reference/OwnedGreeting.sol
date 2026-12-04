// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract OwnedGreeting {
    address public owner;
    string public message;

    constructor(string memory initialMessage) {
        owner = msg.sender;
        message = initialMessage;
    }

    function updateMessage(string calldata nextMessage) external {
        require(msg.sender == owner, "Not owner");
        require(bytes(nextMessage).length > 0, "Empty");
        message = nextMessage;
    }
}
