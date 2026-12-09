// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ShopPrice.sol";

contract ShopPriceHiddenTest is Test {
    function testHiddenStrangerZeroPriceGetsNotOwnerFirst() public {
        ShopPrice shop = new ShopPrice(1 ether);
        vm.prank(address(0xBAD));
        vm.expectRevert(ShopPrice.NotOwner.selector);
        shop.setPrice(0);
        assertEq(shop.getPrice(), 1 ether);
    }

    function testHiddenOnlyTheRealDeployerIsOwner() public {
        address alice = address(0xA11CE);
        vm.prank(alice);
        ShopPrice shop = new ShopPrice(3 ether);
        assertEq(shop.owner(), alice);

        // The test contract did not deploy this shop, so it is a stranger here.
        vm.expectRevert(ShopPrice.NotOwner.selector);
        shop.setPrice(2 ether);
        assertEq(shop.getPrice(), 3 ether);

        vm.prank(alice);
        shop.setPrice(1);
        assertEq(shop.getPrice(), 1);

        vm.prank(alice);
        shop.setPrice(type(uint256).max);
        assertEq(shop.getPrice(), type(uint256).max);
    }
}
