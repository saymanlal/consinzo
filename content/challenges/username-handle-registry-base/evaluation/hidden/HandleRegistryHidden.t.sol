// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/HandleRegistry.sol";

contract HandleRegistryHiddenTest is Test {
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function testHiddenFailedSecondClaimLeavesHandleFree() public {
        HandleRegistry registry = new HandleRegistry();
        vm.prank(alice);
        registry.claim("alice");

        vm.prank(alice);
        vm.expectRevert(HandleRegistry.AlreadyHasHandle.selector);
        registry.claim("spare");
        assertEq(registry.ownerOf("spare"), address(0));

        // Another user can still take the handle Alice failed to grab.
        vm.prank(bob);
        registry.claim("spare");
        assertEq(registry.ownerOf("spare"), bob);
        assertEq(registry.handleOf(bob), "spare");
    }

    function testHiddenLengthIsCountedInBytes() public {
        HandleRegistry registry = new HandleRegistry();

        // Two characters but three bytes: valid.
        vm.prank(alice);
        registry.claim(unicode"éa");
        assertEq(registry.ownerOf(unicode"éa"), alice);

        // Nine characters but eighteen bytes: too long.
        vm.prank(bob);
        vm.expectRevert(HandleRegistry.InvalidLength.selector);
        registry.claim(unicode"ééééééééé");

        vm.prank(bob);
        vm.expectRevert(HandleRegistry.InvalidLength.selector);
        registry.claim("");
    }

    function testHiddenHandlesAreCaseSensitive() public {
        HandleRegistry registry = new HandleRegistry();
        vm.prank(alice);
        registry.claim("Alice");
        vm.prank(bob);
        registry.claim("alice");
        assertEq(registry.ownerOf("Alice"), alice);
        assertEq(registry.ownerOf("alice"), bob);
    }
}
