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
        require(sku > 0 && bytes(name).length > 0 && price > 0, "Invalid");
        require(!products[sku].exists, "Duplicate SKU");
        products[sku] = Product({ name: name, price: price, stock: stock, exists: true });
    }

    function purchase(uint256 sku, uint256 qty) external returns (uint256 totalCost) {
        Product storage p = products[sku];
        require(p.exists, "Missing");
        require(qty > 0 && p.stock >= qty, "Insufficient stock");
        p.stock -= qty;
        return p.price * qty;
    }

    function getProduct(uint256 sku) external view returns (Product memory) {
        require(products[sku].exists, "Missing");
        return products[sku];
    }
}
