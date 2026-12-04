// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentStructRegistry.sol";

contract StudentStructRegistryHiddenTest is Test {
    function testHiddenMissingAndDuplicateRevert() public {
        StudentStructRegistry reg = new StudentStructRegistry();
        reg.addStudent(2, "Neha", 88);
        vm.expectRevert();
        reg.addStudent(2, "Other", 50);
        vm.expectRevert();
        reg.markGraduated(99);
    }
}
