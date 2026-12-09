// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title ArcadeCounter
/// @notice Counts plays of a cheap on-chain mini game.
contract ArcadeCounter {
    uint256 public totalPlays;
    mapping(address => uint256) public playsOf;

    function play() external {
        totalPlays += 1;
        playsOf[msg.sender] += 1;
    }

    function getPlays(address player) external view returns (uint256) {
        return playsOf[player];
    }
}
