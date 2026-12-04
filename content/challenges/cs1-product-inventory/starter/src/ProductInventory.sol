// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ProductInventory {
    struct Product {
        string name;
        uint256 price;
        uint256 stock;
        bool exists;
    }

    mapping(uint256 => Product) private products;

    function addProduct(uint256 sku, string calldata name, uint256 price, uint256 stock) external {
        // TODO: add unique SKU
        revert("NOT_IMPLEMENTED");
    }

    function purchase(uint256 sku, uint256 qty) external returns (uint256 totalCost) {
        // TODO: validate stock >= qty, deduct stock, return price * qty
        revert("NOT_IMPLEMENTED");
    }

    function getProduct(uint256 sku) external view returns (Product memory) {
        require(products[sku].exists, "Missing");
        return products[sku];
    }
}
