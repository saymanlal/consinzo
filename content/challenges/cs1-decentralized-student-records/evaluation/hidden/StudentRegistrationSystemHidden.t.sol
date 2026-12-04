// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentRegistrationSystem.sol";

contract StudentRegistrationSystemHiddenTest is Test {
    function testHiddenDuplicateWalletAndUnauthorizedBlocked() public {
        StudentRegistrationSystem sys = new StudentRegistrationSystem();
        address w = address(0xA11CE);
        sys.registerStudent(1, w, "A", "CS");
        vm.expectRevert();
        sys.registerStudent(2, w, "B", "CS");
        vm.prank(address(0xBAD));
        vm.expectRevert();
        sys.updateScore(1, 50);
    }
}
