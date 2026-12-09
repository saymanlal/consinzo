// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title ShopPrice
/// @notice A price tag (in wei) for an item sold for BNB.
contract ShopPrice {
    error NotOwner();
    error ZeroPrice();

    address public owner;
    uint256 public priceWei;

    constructor(uint256 initialPriceWei) {
        owner = msg.sender;
        priceWei = initialPriceWei;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function setPrice(uint256 newPrice) external onlyOwner {
        if (newPrice == 0) revert ZeroPrice();
        priceWei = newPrice;
    }

    function getPrice() external view returns (uint256) {
        return priceWei;
    }
}
