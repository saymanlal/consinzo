// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EventBoard {
    mapping(address => string) public latestNote;
    uint256 public totalPosts;

    event NotePosted(address indexed author, uint256 indexed postId, string content);

    function postNote(string calldata content) external {
        // TODO: require non-empty content, update latestNote, increment totalPosts, and emit NotePosted
        revert("NOT_IMPLEMENTED");
    }
}
