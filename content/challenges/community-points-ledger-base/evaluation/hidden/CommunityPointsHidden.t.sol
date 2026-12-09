// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/CommunityPoints.sol";

contract CommunityPointsHiddenTest is Test {
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    function testHiddenSelfTransferLeavesBalanceUnchanged() public {
        CommunityPoints points = new CommunityPoints();
        points.award(alice, 40);
        vm.prank(alice);
        points.transfer(alice, 40);
        assertEq(points.balanceOf(alice), 40);
        assertEq(points.totalPoints(), 40);

        vm.prank(alice);
        points.transfer(alice, 15);
        assertEq(points.balanceOf(alice), 40);
    }

    function testHiddenTotalConservedAcrossChainOfTransfers() public {
        CommunityPoints points = new CommunityPoints();
        points.award(alice, 60);
        points.award(bob, 40);

        vm.prank(alice);
        points.transfer(bob, 60); // full balance
        vm.prank(bob);
        points.transfer(carol, 75);
        vm.prank(carol);
        points.transfer(alice, 0); // zero amount is a no-op

        assertEq(points.balanceOf(alice), 0);
        assertEq(points.balanceOf(bob), 25);
        assertEq(points.balanceOf(carol), 75);
        assertEq(points.totalPoints(), 100);
        assertEq(
            points.balanceOf(alice) + points.balanceOf(bob) + points.balanceOf(carol),
            points.totalPoints()
        );
    }

    function testHiddenEmptyAccountCannotTransfer() public {
        CommunityPoints points = new CommunityPoints();
        vm.prank(carol);
        vm.expectRevert(CommunityPoints.InsufficientPoints.selector);
        points.transfer(bob, 1);
        assertEq(points.balanceOf(bob), 0);
    }

    function testHiddenAwardToZeroAddressReverts() public {
        CommunityPoints points = new CommunityPoints();
        vm.expectRevert(CommunityPoints.ZeroAddress.selector);
        points.award(address(0), 10);
        assertEq(points.totalPoints(), 0);
    }
}
