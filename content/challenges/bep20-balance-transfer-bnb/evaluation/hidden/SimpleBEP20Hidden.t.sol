// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SimpleBEP20.sol";

contract SimpleBEP20HiddenTest is Test {
    SimpleBEP20 internal token;
    uint256 internal constant SUPPLY = 5_000 ether;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        token = new SimpleBEP20(SUPPLY);
    }

    function testHiddenTotalSupplyUnchangedByTransfers() public {
        token.transfer(alice, 1_200 ether);
        vm.prank(alice);
        token.transfer(bob, 700 ether);
        vm.prank(bob);
        token.transfer(alice, 100 ether);

        assertEq(token.totalSupply(), SUPPLY);
        assertEq(token.balanceOf(alice), 600 ether);
        assertEq(token.balanceOf(bob), 600 ether);
        assertEq(
            token.balanceOf(address(this)) + token.balanceOf(alice) + token.balanceOf(bob),
            SUPPLY
        );
    }

    function testHiddenSecondHolderCannotOverspend() public {
        token.transfer(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(SimpleBEP20.InsufficientBalance.selector, 10 ether, 10 ether + 1)
        );
        token.transfer(bob, 10 ether + 1);
        assertEq(token.balanceOf(alice), 10 ether);
        assertEq(token.balanceOf(bob), 0);
    }

    function testHiddenSelfTransferKeepsBalance() public {
        bool ok = token.transfer(address(this), 300 ether);
        assertTrue(ok);
        assertEq(token.balanceOf(address(this)), SUPPLY);
    }

    function testHiddenZeroAmountTransferIsAllowed() public {
        vm.prank(bob);
        bool ok = token.transfer(alice, 0);
        assertTrue(ok);
        assertEq(token.balanceOf(alice), 0);
    }
}
