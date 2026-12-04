// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentIdDirectory.sol";

contract StudentIdDirectoryHiddenTest is Test {
    function testHiddenDuplicateAndMissingRevert() public {
        StudentIdDirectory dir = new StudentIdDirectory();
        dir.register(7, "Rohan");
        vm.expectRevert();
        dir.register(7, "Imposter");
        vm.expectRevert();
        dir.getStudentName(999);
    }
}
