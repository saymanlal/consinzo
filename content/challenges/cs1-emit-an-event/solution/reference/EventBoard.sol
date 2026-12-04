// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EventBoard {
    mapping(address => string) public latestNote;
    uint256 public totalPosts;

    event NotePosted(address indexed author, uint256 indexed postId, string content);

    function postNote(string calldata content) external {
        require(bytes(content).length > 0, "Empty content");
        totalPosts += 1;
        latestNote[msg.sender] = content;
        emit NotePosted(msg.sender, totalPosts, content);
    }
}
