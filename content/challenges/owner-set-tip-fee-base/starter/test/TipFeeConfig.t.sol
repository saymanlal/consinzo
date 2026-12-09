// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipFeeConfig.sol";

contract TipFeeConfigTest is Test {
    TipFeeConfig internal config;
    address internal stranger = address(0xBEEF);

    function setUp() public {
        config = new TipFeeConfig();
    }

    function testOwnerIsDeployer() public {
        assertEq(config.owner(), address(this));
    }

    function testNonOwnerCannotSetFee() public {
        vm.prank(stranger);
        vm.expectRevert(TipFeeConfig.NotOwner.selector);
        config.setFeeBps(100);
        assertEq(config.feeBps(), 0);
    }

    function testFeeAboveCapReverts() public {
        vm.expectRevert(TipFeeConfig.FeeTooHigh.selector);
        config.setFeeBps(501);
        assertEq(config.feeBps(), 0);

        config.setFeeBps(500);
        assertEq(config.feeBps(), 500);
    }

    function testFeeForComputesBasisPoints() public {
        assertEq(config.feeFor(1 ether), 0);

        config.setFeeBps(250);
        assertEq(config.feeFor(10_000), 250);
        assertEq(config.feeFor(1 ether), 0.025 ether);
        assertEq(config.feeFor(399), 9);
        assertEq(config.feeFor(0), 0);

        config.setFeeBps(500);
        assertEq(config.feeFor(2 ether), 0.1 ether);
    }
}
