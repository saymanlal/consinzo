// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ReferralRegistry.sol";

contract ReferralRegistryHiddenTest is Test {
    ReferralRegistry internal registry;
    address internal alice = address(0xA11CE);

    function setUp() public {
        registry = new ReferralRegistry();
    }

    function testHiddenZeroAddressRejected() public {
        vm.prank(alice);
        vm.expectRevert(ReferralRegistry.ZeroAddress.selector);
        registry.setReferrer(address(0));

        assertFalse(registry.hasReferrer(alice));
        assertEq(registry.referralCount(address(0)), 0);
    }

    function testHiddenManyUsersSameReferrer() public {
        for (uint160 i = 1; i <= 5; i++) {
            vm.prank(address(0x1000 + i));
            registry.setReferrer(alice);
        }
        assertEq(registry.referralCount(alice), 5);
        assertEq(registry.referrerOf(address(0x1003)), alice);
    }

    function testHiddenReferredUserCanReferOthersAndStillOnlyOnce() public {
        address bob = address(0xB0B);
        address carol = address(0xCA201);

        vm.prank(bob);
        registry.setReferrer(alice);
        vm.prank(carol);
        registry.setReferrer(bob);

        assertEq(registry.referralCount(alice), 1);
        assertEq(registry.referralCount(bob), 1);
        assertEq(registry.referrerOf(carol), bob);

        // A user may not switch inviters even to someone they invited.
        vm.prank(bob);
        vm.expectRevert(ReferralRegistry.AlreadySet.selector);
        registry.setReferrer(carol);
        assertEq(registry.referralCount(carol), 0);
    }
}
