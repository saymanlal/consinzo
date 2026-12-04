// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/AttendanceManager.sol";

contract AttendanceManagerHiddenTest is Test {
    function testHiddenDuplicateReverts() public {
        AttendanceManager am = new AttendanceManager();
        address s1 = address(0x1);
        vm.prank(s1);
        am.markPresent(3);
        vm.prank(s1);
        vm.expectRevert();
        am.markPresent(3);
        assertEq(am.sessionCount(3), 1);
    }
}
