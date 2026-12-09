// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ReferralRegistry.sol";

contract ReferralRegistryTest is Test {
    ReferralRegistry internal registry;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        registry = new ReferralRegistry();
    }

    function testSetReferrerStoresAndCounts() public {
        vm.prank(bob);
        registry.setReferrer(alice);

        assertEq(registry.referrerOf(bob), alice);
        assertEq(registry.referralCount(alice), 1);
        assertTrue(registry.hasReferrer(bob));
        assertFalse(registry.hasReferrer(alice));
    }

    function testSelfReferralReverts() public {
        vm.prank(alice);
        vm.expectRevert(ReferralRegistry.SelfReferral.selector);
        registry.setReferrer(alice);

        assertEq(registry.referrerOf(alice), address(0));
        assertEq(registry.referralCount(alice), 0);
    }

    function testSecondCallRevertsWithAlreadySet() public {
        vm.prank(bob);
        registry.setReferrer(alice);

        address carol = address(0xCA201);
        vm.prank(bob);
        vm.expectRevert(ReferralRegistry.AlreadySet.selector);
        registry.setReferrer(carol);

        assertEq(registry.referrerOf(bob), alice);
        assertEq(registry.referralCount(alice), 1);
        assertEq(registry.referralCount(carol), 0);
    }
}
