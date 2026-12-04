// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EmployeeDirectory.sol";

contract EmployeeDirectoryHiddenTest is Test {
    function testHiddenNonAdminReverts() public {
        EmployeeDirectory hr = new EmployeeDirectory();
        vm.prank(address(0xBAD));
        vm.expectRevert();
        hr.onboard(address(0x1111), "Intruder", 10);
    }
}
