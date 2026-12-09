// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title ArcadeCounter
/// @notice Counts plays of a cheap on-chain mini game.
contract ArcadeCounter {
    uint256 public totalPlays;
    mapping(address => uint256) public playsOf;

    function play() external {
        // TODO: add one to the global total
        // TODO: add one to the caller's own tally
    }

    function getPlays(address player) external view returns (uint256) {
        // TODO: return how many times `player` has played
        player;
        return 0;
    }
}
