// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TaxToken.sol";

contract TaxTokenHiddenTest is Test {
    TaxToken internal token;
    address internal treasury = address(0x7EA5);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant SUPPLY = 1_000_000 ether;

    function setUp() public {
        token = new TaxToken(treasury, SUPPLY, 300); // 3%
        token.transfer(alice, 50_000 ether);
    }

    function _sum() internal view returns (uint256) {
        return token.balanceOf(address(this)) + token.balanceOf(alice) + token.balanceOf(bob)
            + token.balanceOf(carol) + token.balanceOf(treasury);
    }

    function testHiddenSupplyIsConservedAcrossTransfers() public {
        vm.prank(alice);
        token.transfer(bob, 12_345 ether);
        vm.prank(bob);
        token.transfer(carol, 777 ether);
        vm.prank(carol);
        token.transfer(alice, 1 ether);

        token.setTaxBps(1000);
        vm.prank(alice);
        token.transfer(carol, 3_333 ether);

        assertEq(token.totalSupply(), SUPPLY);
        assertEq(_sum(), SUPPLY);
        assertGt(token.balanceOf(treasury), 0);
    }

    function testHiddenTaxRoundsDownAndMaxIsAllowed() public {
        // 3% of 99 wei is 2.97, rounded down to 2.
        vm.prank(alice);
        token.transfer(bob, 99);
        assertEq(token.balanceOf(bob), 97);
        assertEq(token.balanceOf(treasury), 2);

        // Exactly MAX_TAX_BPS is fine.
        token.setTaxBps(1000);
        assertEq(token.taxBps(), 1000);
        vm.prank(alice);
        token.transfer(carol, 1_000 ether);
        assertEq(token.balanceOf(carol), 900 ether);

        // Zero tax moves everything.
        token.setTaxBps(0);
        vm.prank(alice);
        token.transfer(carol, 1_000 ether);
        assertEq(token.balanceOf(carol), 1_900 ether);
    }

    function testHiddenTransferFromToExemptRecipientIsTaxFree() public {
        address pair = address(0x9A1B);
        token.setTaxExempt(pair, true);

        vm.prank(alice);
        token.approve(bob, 5_000 ether);
        vm.prank(bob);
        token.transferFrom(alice, pair, 4_000 ether);

        assertEq(token.balanceOf(pair), 4_000 ether);
        assertEq(token.balanceOf(treasury), 0);
        assertEq(token.allowance(alice, bob), 1_000 ether);

        vm.prank(bob);
        vm.expectRevert(TaxToken.InsufficientAllowance.selector);
        token.transferFrom(alice, carol, 1_001 ether);
    }
}
