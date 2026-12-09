// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ProfileStatus.sol";

contract ProfileStatusHiddenTest is Test {
    function testHiddenLongStatusRoundTrips() public {
        ProfileStatus profile = new ProfileStatus();
        string memory longText = "Building a tipping app on Base this weekend, come say gm in the replies!";
        vm.prank(address(0xCAFE));
        profile.setStatus(longText);
        assertEq(profile.statusOf(address(0xCAFE)), longText);
    }

    function testHiddenEmptyStatusClears() public {
        ProfileStatus profile = new ProfileStatus();
        vm.prank(address(0xCAFE));
        profile.setStatus("temporary");
        vm.prank(address(0xCAFE));
        profile.setStatus("");
        assertEq(profile.statusOf(address(0xCAFE)), "");
    }

    function testHiddenStatusIsKeyedBySender() public {
        ProfileStatus profile = new ProfileStatus();
        profile.setStatus("from the test contract");
        assertEq(profile.statusOf(address(this)), "from the test contract");
        assertEq(profile.statusOf(address(0xCAFE)), "");
    }
}
