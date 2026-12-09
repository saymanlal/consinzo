// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice A tiny post feed for Base. Apps read post text from PostPublished logs.
contract PostFeed {
    event PostPublished(uint256 indexed postId, address indexed author, string text);

    uint256 public postCount;
    mapping(uint256 => address) public authorOf;

    function publish(string calldata text) external returns (uint256 postId) {
        postId = ++postCount;
        authorOf[postId] = msg.sender;
        emit PostPublished(postId, msg.sender, text);
    }
}
