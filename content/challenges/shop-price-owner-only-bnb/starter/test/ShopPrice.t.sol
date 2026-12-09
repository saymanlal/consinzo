// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ShopPrice.sol";

contract ShopPriceTest is Test {
    ShopPrice internal shop;
    address internal stranger = address(0xB0B);

    function setUp() public {
        shop = new ShopPrice(0.05 ether);
    }

    function testOwnerIsDeployerAndStartingPrice() public {
        assertEq(shop.owner(), address(this));
        assertEq(shop.getPrice(), 0.05 ether);
    }

    function testOwnerCanChangePrice() public {
        shop.setPrice(0.08 ether);
        assertEq(shop.getPrice(), 0.08 ether);
        assertEq(shop.priceWei(), 0.08 ether);
    }

    function testNonOwnerRevertsWithNotOwner() public {
        vm.prank(stranger);
        vm.expectRevert(ShopPrice.NotOwner.selector);
        shop.setPrice(0.01 ether);
        assertEq(shop.getPrice(), 0.05 ether);
    }

    function testZeroPriceRevertsWithZeroPrice() public {
        vm.expectRevert(ShopPrice.ZeroPrice.selector);
        shop.setPrice(0);
        assertEq(shop.getPrice(), 0.05 ether);
    }
}
