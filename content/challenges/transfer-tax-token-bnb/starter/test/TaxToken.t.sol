// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TaxToken.sol";

contract TaxTokenTest is Test {
    TaxToken internal token;
    address internal treasury = address(0x7EA5);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal spender = address(0x5BE7D);

    uint256 internal constant SUPPLY = 1_000_000 ether;

    function setUp() public {
        // The test contract deploys, so it is the owner and is tax exempt.
        token = new TaxToken(treasury, SUPPLY, 500); // 5%
        token.transfer(alice, 10_000 ether);
    }

    function testOwnerDistributionIsTaxFree() public view {
        assertEq(token.balanceOf(alice), 10_000 ether);
        assertEq(token.balanceOf(treasury), 0);
    }

    function testNormalTransferSendsTaxToTreasury() public {
        vm.prank(alice);
        token.transfer(bob, 1_000 ether);

        assertEq(token.balanceOf(alice), 9_000 ether);
        assertEq(token.balanceOf(bob), 950 ether);
        assertEq(token.balanceOf(treasury), 50 ether);
    }

    function testExemptSenderOrRecipientMovesFullAmount() public {
        token.setTaxExempt(alice, true);

        vm.prank(alice);
        token.transfer(bob, 1_000 ether);
        assertEq(token.balanceOf(bob), 1_000 ether);

        token.setTaxExempt(alice, false);
        token.setTaxExempt(bob, true);
        vm.prank(alice);
        token.transfer(bob, 500 ether);
        assertEq(token.balanceOf(bob), 1_500 ether);
        assertEq(token.balanceOf(treasury), 0);
    }

    function testTaxSettingsAreCappedAndOwnerOnly() public {
        vm.expectRevert(TaxToken.TaxTooHigh.selector);
        token.setTaxBps(1001);

        vm.prank(alice);
        vm.expectRevert(TaxToken.NotOwner.selector);
        token.setTaxBps(100);

        vm.prank(alice);
        vm.expectRevert(TaxToken.NotOwner.selector);
        token.setTaxExempt(alice, true);

        token.setTaxBps(200);
        assertEq(token.taxBps(), 200);
        assertFalse(token.isTaxExempt(alice));
    }

    function testTransferFromAppliesTaxAndSpendsFullAllowance() public {
        vm.prank(alice);
        token.approve(spender, 2_000 ether);

        vm.prank(spender);
        token.transferFrom(alice, bob, 2_000 ether);

        assertEq(token.balanceOf(bob), 1_900 ether);
        assertEq(token.balanceOf(treasury), 100 ether);
        assertEq(token.balanceOf(alice), 8_000 ether);
        assertEq(token.allowance(alice, spender), 0);
    }
}
