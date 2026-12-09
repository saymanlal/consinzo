// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ProfileStatus.sol";

contract ProfileStatusTest is Test {
    ProfileStatus internal profile;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        profile = new ProfileStatus();
    }

    function testEmptyByDefault() public {
        assertEq(profile.statusOf(alice), "");
    }

    function testSetAndReadStatus() public {
        vm.prank(alice);
        profile.setStatus("gm from Base");
        assertEq(profile.statusOf(alice), "gm from Base");
    }

    function testCallersAreIndependent() public {
        vm.prank(alice);
        profile.setStatus("alice here");
        vm.prank(bob);
        profile.setStatus("bob here");
        assertEq(profile.statusOf(alice), "alice here");
        assertEq(profile.statusOf(bob), "bob here");
    }

    function testOverwriteOnlyOwnStatus() public {
        vm.prank(alice);
        profile.setStatus("first");
        vm.prank(bob);
        profile.setStatus("bob status");
        vm.prank(alice);
        profile.setStatus("second");
        assertEq(profile.statusOf(alice), "second");
        assertEq(profile.statusOf(bob), "bob status");
    }
}
