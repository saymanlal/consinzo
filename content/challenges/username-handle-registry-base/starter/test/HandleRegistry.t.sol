// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/HandleRegistry.sol";

contract HandleRegistryTest is Test {
    HandleRegistry internal registry;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        registry = new HandleRegistry();
    }

    function testValidClaimSetsBothLookups() public {
        vm.prank(alice);
        registry.claim("alice");
        assertEq(registry.ownerOf("alice"), alice);
        assertEq(registry.handleOf(alice), "alice");
    }

    function testTakenHandleReverts() public {
        vm.prank(alice);
        registry.claim("based");

        vm.prank(bob);
        vm.expectRevert(HandleRegistry.HandleTaken.selector);
        registry.claim("based");
        assertEq(registry.ownerOf("based"), alice);
        assertEq(registry.handleOf(bob), "");
    }

    function testLengthBounds() public {
        vm.prank(alice);
        vm.expectRevert(HandleRegistry.InvalidLength.selector);
        registry.claim("ab"); // 2 bytes

        vm.prank(alice);
        vm.expectRevert(HandleRegistry.InvalidLength.selector);
        registry.claim("abcdefghijklmnopq"); // 17 bytes

        vm.prank(alice);
        registry.claim("abc"); // 3 bytes
        assertEq(registry.ownerOf("abc"), alice);

        vm.prank(bob);
        registry.claim("abcdefghijklmnop"); // 16 bytes
        assertEq(registry.ownerOf("abcdefghijklmnop"), bob);
    }

    function testSecondClaimBySameCallerReverts() public {
        vm.prank(alice);
        registry.claim("alice");

        vm.prank(alice);
        vm.expectRevert(HandleRegistry.AlreadyHasHandle.selector);
        registry.claim("alice2");
        assertEq(registry.handleOf(alice), "alice");
    }

    function testUnclaimedHandleHasNoOwner() public {
        assertEq(registry.ownerOf("nobody"), address(0));
        assertEq(registry.handleOf(bob), "");
    }
}
