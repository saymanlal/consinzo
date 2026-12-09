// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AllowanceToken.sol";

contract AllowanceTokenTest is Test {
    AllowanceToken internal token;
    uint256 internal constant SUPPLY = 1_000_000 ether;
    address internal router = address(0xD0E5);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        token = new AllowanceToken(SUPPLY);
    }

    function testApproveSetsAllowance() public {
        bool ok = token.approve(router, 500 ether);
        assertTrue(ok, "approve must return true");
        assertEq(token.allowance(address(this), router), 500 ether);
        assertEq(token.allowance(router, address(this)), 0);
    }

    function testTransferFromMovesTokensAndSpendsAllowance() public {
        token.approve(router, 500 ether);
        vm.prank(router);
        bool ok = token.transferFrom(address(this), bob, 200 ether);
        assertTrue(ok, "transferFrom must return true");
        assertEq(token.balanceOf(bob), 200 ether);
        assertEq(token.balanceOf(address(this)), SUPPLY - 200 ether);
        assertEq(token.allowance(address(this), router), 300 ether);
    }

    function testTransferFromBeyondAllowanceReverts() public {
        token.approve(router, 100 ether);
        vm.prank(router);
        vm.expectRevert(abi.encodeWithSelector(AllowanceToken.InsufficientAllowance.selector));
        token.transferFrom(address(this), bob, 100 ether + 1);
    }

    function testTransferFromBeyondBalanceReverts() public {
        token.transfer(alice, 50 ether);
        vm.prank(alice);
        token.approve(router, 1_000 ether);

        vm.prank(router);
        vm.expectRevert(
            abi.encodeWithSelector(AllowanceToken.InsufficientBalance.selector, 50 ether, 51 ether)
        );
        token.transferFrom(alice, bob, 51 ether);
    }
}
