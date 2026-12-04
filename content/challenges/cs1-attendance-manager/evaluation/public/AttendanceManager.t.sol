// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/AttendanceManager.sol";

contract AttendanceManagerTest is Test {
    function testSessionCheckIn() public {
        AttendanceManager am = new AttendanceManager();
        address s1 = address(0x1);
        address s2 = address(0x2);
        vm.prank(s1);
        am.markPresent(1);
        vm.prank(s2);
        am.markPresent(1);
        assertTrue(am.attended(1, s1));
        assertEq(am.sessionCount(1), 2);
    }
}
