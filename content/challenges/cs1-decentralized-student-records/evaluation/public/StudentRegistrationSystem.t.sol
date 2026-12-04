// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentRegistrationSystem.sol";

contract StudentRegistrationSystemTest is Test {
    function testRegisterAndScore() public {
        StudentRegistrationSystem sys = new StudentRegistrationSystem();
        address w = address(0xA11CE);
        sys.registerStudent(101, w, "Arjun", "Blockchain");
        sys.updateScore(101, 95);
        assertEq(sys.studentCount(), 1);
        assertEq(sys.rollByWallet(w), 101);
        assertEq(sys.getStudent(101).score, 95);
    }
}
