// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract FavoriteNumber {
    mapping(address => uint256) private favorites;

    function setFavorite(uint256 num) external {
        favorites[msg.sender] = num;
    }

    function getFavorite(address user) external view returns (uint256) {
        return favorites[user];
    }
}
