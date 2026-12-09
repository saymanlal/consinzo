// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/CommunityPoints.sol";

contract CommunityPointsTest is Test {
    CommunityPoints internal points;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        points = new CommunityPoints();
    }

    function testAwardIncreasesBalanceAndTotal() public {
        points.award(alice, 100);
        assertEq(points.balanceOf(alice), 100);
        assertEq(points.totalPoints(), 100);

        points.award(alice, 25);
        points.award(bob, 5);
        assertEq(points.balanceOf(alice), 125);
        assertEq(points.balanceOf(bob), 5);
        assertEq(points.totalPoints(), 130);
    }

    function testNonIssuerCannotAward() public {
        vm.prank(alice);
        vm.expectRevert(CommunityPoints.NotIssuer.selector);
        points.award(alice, 1_000);
        assertEq(points.balanceOf(alice), 0);
        assertEq(points.totalPoints(), 0);
    }

    function testTransferMovesPointsAndKeepsTotal() public {
        points.award(alice, 100);
        vm.prank(alice);
        points.transfer(bob, 30);
        assertEq(points.balanceOf(alice), 70);
        assertEq(points.balanceOf(bob), 30);
        assertEq(points.totalPoints(), 100);
    }

    function testTransferMoreThanBalanceReverts() public {
        points.award(alice, 50);
        vm.prank(alice);
        vm.expectRevert(CommunityPoints.InsufficientPoints.selector);
        points.transfer(bob, 51);
        assertEq(points.balanceOf(alice), 50);
        assertEq(points.balanceOf(bob), 0);
        assertEq(points.totalPoints(), 50);
    }

    function testTransferToZeroAddressReverts() public {
        points.award(alice, 50);
        vm.prank(alice);
        vm.expectRevert(CommunityPoints.ZeroAddress.selector);
        points.transfer(address(0), 10);
        assertEq(points.balanceOf(alice), 50);
    }
}
