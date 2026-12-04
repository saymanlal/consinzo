// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract FavoriteNumber {
    mapping(address => uint256) private favorites;

    function setFavorite(uint256 num) external {
        // TODO: save num for msg.sender
        revert("NOT_IMPLEMENTED");
    }

    function getFavorite(address user) external view returns (uint256) {
        // TODO: return favorite number for user
        return 0;
    }
}
