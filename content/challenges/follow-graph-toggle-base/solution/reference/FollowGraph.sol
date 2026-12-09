// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice The follow list behind an onchain social app on Base.
contract FollowGraph {
    /// isFollowing[follower][account] is true when follower follows account.
    mapping(address => mapping(address => bool)) public isFollowing;
    mapping(address => uint256) public followerCount;

    function follow(address account) external {
        if (isFollowing[msg.sender][account]) return;
        isFollowing[msg.sender][account] = true;
        followerCount[account] += 1;
    }

    function unfollow(address account) external {
        if (!isFollowing[msg.sender][account]) return;
        isFollowing[msg.sender][account] = false;
        followerCount[account] -= 1;
    }
}
