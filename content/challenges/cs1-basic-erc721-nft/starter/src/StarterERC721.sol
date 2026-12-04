// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StarterERC721 {
    address public owner;
    uint256 public nextTokenId = 1;
    mapping(uint256 => address) private owners;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => address) public getApproved;

    constructor() {
        owner = msg.sender;
    }

    function mint(address to) external returns (uint256 tokenId) {
        // TODO: owner only, to != address(0), assign tokenId, update balanceOf
        revert("NOT_IMPLEMENTED");
    }

    function ownerOf(uint256 tokenId) public view returns (address) {
        address o = owners[tokenId];
        require(o != address(0), "Nonexistent token");
        return o;
    }

    function approve(address to, uint256 tokenId) external {
        // TODO: only ownerOf(tokenId) can set getApproved[tokenId]
        revert("NOT_IMPLEMENTED");
    }

    function transferFrom(address from, address to, uint256 tokenId) external {
        // TODO: check from == ownerOf, caller is owner or approved, to != address(0), move ownership & clear approval
        revert("NOT_IMPLEMENTED");
    }
}
