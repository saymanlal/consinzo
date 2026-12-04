// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ProductInventory.sol";

contract ProductInventoryTest is Test {
    function testAddAndPurchase() public {
        ProductInventory inv = new ProductInventory();
        inv.addProduct(10, "Hardware Key", 50, 8);
        uint256 cost = inv.purchase(10, 3);
        assertEq(cost, 150);
        assertEq(inv.getProduct(10).stock, 5);
    }
}
