// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentIdDirectory.sol";

contract StudentIdDirectoryTest is Test {
    function testRegisterAndLookup() public {
        StudentIdDirectory dir = new StudentIdDirectory();
        dir.register(101, "Ananya");
        assertEq(dir.getStudentName(101), "Ananya");
        assertEq(dir.totalStudents(), 1);
    }
}
