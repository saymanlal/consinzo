// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AllowlistSale.sol";

contract AllowlistSaleHiddenTest is Test {
    AllowlistSale internal sale;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    uint256 internal constant START = 1_700_000_100;
    uint256 internal constant END = 1_700_001_100;

    receive() external payable {}

    function setUp() public {
        sale = new AllowlistSale(START, END, 500, 2 ether, 3 ether);
        address[] memory users = new address[](2);
        users[0] = alice;
        users[1] = bob;
        sale.setAllowlisted(users, true);
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function testHiddenWithdrawGuards() public {
        vm.warp(START);
        vm.prank(alice);
        sale.buy{value: 1 ether}();

        // Owner cannot pull funds while the sale is still running.
        vm.warp(END - 1);
        vm.expectRevert(AllowlistSale.SaleNotEnded.selector);
        sale.withdrawProceeds();

        // Nobody but the owner can pull funds, even after the end.
        vm.warp(END + 1);
        vm.prank(alice);
        vm.expectRevert(AllowlistSale.NotOwner.selector);
        sale.withdrawProceeds();
        assertEq(address(sale).balance, 1 ether);

        uint256 before = address(this).balance;
        sale.withdrawProceeds();
        assertEq(address(this).balance, before + 1 ether);
    }

    function testHiddenExactCapsAreAllowed() public {
        vm.warp(START + 5);
        vm.prank(alice);
        sale.buy{value: 2 ether}();
        assertEq(sale.purchased(alice), 2 ether * 500);

        vm.prank(bob);
        sale.buy{value: 1 ether}();
        assertEq(sale.totalRaised(), 3 ether);

        // The sale is full: even 1 wei more is rejected.
        vm.prank(bob);
        vm.expectRevert(AllowlistSale.HardCapExceeded.selector);
        sale.buy{value: 1}();
    }

    function testHiddenZeroBuyAndRemovedUserRejected() public {
        vm.warp(START + 5);
        vm.prank(alice);
        vm.expectRevert(AllowlistSale.ZeroContribution.selector);
        sale.buy{value: 0}();

        address[] memory users = new address[](1);
        users[0] = bob;
        sale.setAllowlisted(users, false);
        assertFalse(sale.isAllowlisted(bob));

        vm.prank(bob);
        vm.expectRevert(AllowlistSale.NotAllowlisted.selector);
        sale.buy{value: 1 ether}();
        assertEq(sale.purchased(bob), 0);
    }
}
