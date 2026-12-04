// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ComplaintRegistry.sol";

contract ComplaintRegistryTest is Test {
    function testComplaintLifecycle() public {
        ComplaintRegistry cr = new ComplaintRegistry();
        vm.prank(address(0xC171));
        uint256 id = cr.fileComplaint("Streetlight broken");
        cr.markInReview(id);
        cr.resolveComplaint(id);
        (, , ComplaintRegistry.Stage st) = cr.complaints(id);
        assertEq(uint256(st), 2);
    }
}
