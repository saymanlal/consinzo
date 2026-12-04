// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentStructRegistry.sol";

contract StudentStructRegistryTest is Test {
    function testAddAndGraduate() public {
        StudentStructRegistry reg = new StudentStructRegistry();
        reg.addStudent(1, "Kiran", 94);
        StudentStructRegistry.Student memory s = reg.getStudent(1);
        assertEq(s.name, "Kiran");
        assertEq(s.grade, 94);
        assertFalse(s.graduated);
        reg.markGraduated(1);
        assertTrue(reg.getStudent(1).graduated);
    }
}
