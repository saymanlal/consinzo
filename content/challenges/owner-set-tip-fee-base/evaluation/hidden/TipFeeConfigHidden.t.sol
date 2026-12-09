// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipFeeConfig.sol";

contract TipFeeConfigHiddenTest is Test {
    address internal stranger = address(0xBEEF);

    function testHiddenOwnerCheckComesBeforeCap() public {
        TipFeeConfig config = new TipFeeConfig();
        vm.prank(stranger);
        vm.expectRevert(TipFeeConfig.NotOwner.selector);
        config.setFeeBps(10_000);
    }

    function testHiddenStrangerCannotResetConfiguredFee() public {
        TipFeeConfig config = new TipFeeConfig();
        config.setFeeBps(120);

        vm.prank(stranger);
        vm.expectRevert(TipFeeConfig.NotOwner.selector);
        config.setFeeBps(0);
        assertEq(config.feeBps(), 120);

        // The owner can still lower the fee back to zero.
        config.setFeeBps(0);
        assertEq(config.feeBps(), 0);
        assertEq(config.feeFor(5 ether), 0);
    }

    function testHiddenDeployerViaPrankBecomesOwner() public {
        vm.prank(stranger);
        TipFeeConfig config = new TipFeeConfig();
        assertEq(config.owner(), stranger);

        vm.expectRevert(TipFeeConfig.NotOwner.selector);
        config.setFeeBps(10);
    }

    function testHiddenFeeForRoundsDownAndHandlesLargeAmounts() public {
        TipFeeConfig config = new TipFeeConfig();
        config.setFeeBps(500);
        assertEq(config.feeFor(19), 0);
        assertEq(config.feeFor(20), 1);
        assertEq(config.feeFor(1_000_000 ether), 50_000 ether);
    }
}
