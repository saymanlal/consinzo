// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AllowlistSale.sol";

contract AllowlistSaleTest is Test {
    AllowlistSale internal sale;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal mallory = address(0xBAD);

    uint256 internal constant START = 1_700_000_100;
    uint256 internal constant END = 1_700_001_100;
    uint256 internal constant RATE = 1_000;

    // The test contract is the sale owner, so it must accept the proceeds.
    receive() external payable {}

    function setUp() public {
        sale = new AllowlistSale(START, END, RATE, 2 ether, 5 ether);
        address[] memory users = new address[](2);
        users[0] = alice;
        users[1] = bob;
        sale.setAllowlisted(users, true);
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
        vm.deal(mallory, 10 ether);
    }

    function testOnlyAllowlistedCanBuyAndOnlyOwnerEditsList() public {
        vm.warp(START);
        vm.prank(alice);
        sale.buy{value: 1 ether}();
        assertEq(sale.contributed(alice), 1 ether);

        vm.prank(mallory);
        vm.expectRevert(AllowlistSale.NotAllowlisted.selector);
        sale.buy{value: 1 ether}();

        address[] memory users = new address[](1);
        users[0] = mallory;
        vm.prank(mallory);
        vm.expectRevert(AllowlistSale.NotOwner.selector);
        sale.setAllowlisted(users, true);
        assertFalse(sale.isAllowlisted(mallory));
    }

    function testBuyOutsideWindowReverts() public {
        vm.warp(START - 1);
        vm.prank(alice);
        vm.expectRevert(AllowlistSale.SaleNotActive.selector);
        sale.buy{value: 1 ether}();

        vm.warp(END);
        vm.prank(alice);
        vm.expectRevert(AllowlistSale.SaleNotActive.selector);
        sale.buy{value: 1 ether}();

        assertEq(sale.totalRaised(), 0);
    }

    function testWalletCapAndHardCapEnforced() public {
        vm.warp(START + 10);
        vm.prank(alice);
        sale.buy{value: 1.5 ether}();

        vm.prank(alice);
        vm.expectRevert(AllowlistSale.WalletCapExceeded.selector);
        sale.buy{value: 0.6 ether}();

        // Fill the sale up to 4.5 BNB using a third buyer.
        address carol = address(0xCA201);
        address[] memory users = new address[](1);
        users[0] = carol;
        sale.setAllowlisted(users, true);
        vm.deal(carol, 10 ether);
        vm.prank(carol);
        sale.buy{value: 2 ether}();
        vm.prank(bob);
        sale.buy{value: 1 ether}();

        // 4.5 raised; bob's 1 BNB fits his wallet cap but breaks the 5 BNB hard cap.
        vm.prank(bob);
        vm.expectRevert(AllowlistSale.HardCapExceeded.selector);
        sale.buy{value: 1 ether}();

        assertEq(sale.totalRaised(), 4.5 ether);
    }

    function testPurchasedAccumulatesAtFixedRate() public {
        vm.warp(START + 1);
        vm.prank(alice);
        sale.buy{value: 0.25 ether}();
        vm.prank(alice);
        sale.buy{value: 0.75 ether}();
        vm.prank(bob);
        sale.buy{value: 2 ether}();

        assertEq(sale.purchased(alice), 1 ether * RATE);
        assertEq(sale.purchased(bob), 2 ether * RATE);
        assertEq(sale.contributed(alice), 1 ether);
        assertEq(address(sale).balance, 3 ether);
    }

    function testOwnerWithdrawsWholeBalanceAfterEnd() public {
        vm.warp(START + 1);
        vm.prank(alice);
        sale.buy{value: 2 ether}();
        vm.prank(bob);
        sale.buy{value: 1 ether}();

        vm.warp(END);
        uint256 before = address(this).balance;
        sale.withdrawProceeds();
        assertEq(address(this).balance, before + 3 ether);
        assertEq(address(sale).balance, 0);
    }
}
