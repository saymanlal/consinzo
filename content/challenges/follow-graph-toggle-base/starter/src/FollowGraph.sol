// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice The follow list behind an onchain social app on Base.
contract FollowGraph {
    /// isFollowing[follower][account] is true when follower follows account.
    mapping(address => mapping(address => bool)) public isFollowing;
    mapping(address => uint256) public followerCount;

    function follow(address account) external {
        // TODO: if msg.sender does not follow account yet,
        //       set isFollowing[msg.sender][account] = true and add 1 to followerCount[account]
    }

    function unfollow(address account) external {
        // TODO: if msg.sender follows account,
        //       set isFollowing[msg.sender][account] = false and subtract 1 from followerCount[account]
    }
}
