// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ComplaintRegistry.sol";

contract ComplaintRegistryHiddenTest is Test {
    function testHiddenModeratorOnlyAndOrderEnforced() public {
        ComplaintRegistry cr = new ComplaintRegistry();
        uint256 id = cr.fileComplaint("Water leak");
        vm.expectRevert();
        cr.resolveComplaint(id);
        vm.prank(address(0xBAD));
        vm.expectRevert();
        cr.markInReview(id);
    }
}
