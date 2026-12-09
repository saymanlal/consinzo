// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AllowanceToken.sol";

contract AllowanceTokenHiddenTest is Test {
    AllowanceToken internal token;
    uint256 internal constant SUPPLY = 10_000 ether;
    address internal router = address(0xD0E5);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        token = new AllowanceToken(SUPPLY);
    }

    function testHiddenUnlimitedAllowanceIsNotDecreased() public {
        token.approve(router, type(uint256).max);
        vm.prank(router);
        token.transferFrom(address(this), bob, 1_234 ether);
        assertEq(token.allowance(address(this), router), type(uint256).max);
        assertEq(token.balanceOf(bob), 1_234 ether);
    }

    function testHiddenSecondApproveOverwrites() public {
        token.approve(router, 500 ether);
        token.approve(router, 80 ether);
        assertEq(token.allowance(address(this), router), 80 ether);

        vm.prank(router);
        vm.expectRevert(abi.encodeWithSelector(AllowanceToken.InsufficientAllowance.selector));
        token.transferFrom(address(this), bob, 81 ether);

        token.approve(router, 0);
        assertEq(token.allowance(address(this), router), 0);
    }

    function testHiddenAllowanceIsPerOwnerAndSpender() public {
        // This contract approves the router, alice approves nobody.
        token.transfer(alice, 100 ether);
        token.approve(router, 1_000 ether);

        // The router cannot use this contract's approval to pull alice's tokens.
        vm.prank(router);
        vm.expectRevert(abi.encodeWithSelector(AllowanceToken.InsufficientAllowance.selector));
        token.transferFrom(alice, router, 10 ether);

        // A different spender cannot use the router's approval.
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(AllowanceToken.InsufficientAllowance.selector));
        token.transferFrom(address(this), bob, 10 ether);

        assertEq(token.balanceOf(alice), 100 ether);
        assertEq(token.allowance(address(this), router), 1_000 ether);
    }

    function testHiddenSpendingExactAllowanceLeavesZero() public {
        token.approve(router, 75 ether);
        vm.prank(router);
        token.transferFrom(address(this), alice, 75 ether);
        assertEq(token.allowance(address(this), router), 0);

        vm.prank(router);
        vm.expectRevert(abi.encodeWithSelector(AllowanceToken.InsufficientAllowance.selector));
        token.transferFrom(address(this), alice, 1);
    }
}
