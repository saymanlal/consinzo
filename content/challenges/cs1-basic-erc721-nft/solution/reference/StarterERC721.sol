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
        require(msg.sender == owner && to != address(0), "Invalid mint");
        tokenId = nextTokenId++;
        owners[tokenId] = to;
        balanceOf[to] += 1;
    }

    function ownerOf(uint256 tokenId) public view returns (address) {
        address o = owners[tokenId];
        require(o != address(0), "Nonexistent token");
        return o;
    }

    function approve(address to, uint256 tokenId) external {
        require(msg.sender == ownerOf(tokenId), "Not token owner");
        getApproved[tokenId] = to;
    }

    function transferFrom(address from, address to, uint256 tokenId) external {
        address current = ownerOf(tokenId);
        require(from == current && to != address(0), "Bad transfer");
        require(msg.sender == current || msg.sender == getApproved[tokenId], "Not authorized");
        delete getApproved[tokenId];
        owners[tokenId] = to;
        balanceOf[from] -= 1;
        balanceOf[to] += 1;
    }
}
