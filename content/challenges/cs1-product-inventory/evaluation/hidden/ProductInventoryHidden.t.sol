// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ProductInventory.sol";

contract ProductInventoryHiddenTest is Test {
    function testHiddenOverbuyReverts() public {
        ProductInventory inv = new ProductInventory();
        inv.addProduct(1, "Node Kit", 100, 2);
        vm.expectRevert();
        inv.purchase(1, 3);
        assertEq(inv.getProduct(1).stock, 2);
    }
}
