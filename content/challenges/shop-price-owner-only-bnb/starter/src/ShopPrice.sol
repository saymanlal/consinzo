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

    function setPrice(uint256 newPrice) external {
        // TODO: revert with NotOwner() unless the caller is the owner
        // TODO: revert with ZeroPrice() when newPrice is 0
        // TODO: store the new price
        newPrice;
    }

    function getPrice() external view returns (uint256) {
        return priceWei;
    }
}
