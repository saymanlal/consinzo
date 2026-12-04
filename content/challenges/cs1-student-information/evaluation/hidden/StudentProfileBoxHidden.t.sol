// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentProfileBox.sol";

contract StudentProfileBoxHiddenTest is Test {
    function testHiddenRejectsInvalidInput() public {
        StudentProfileBox box = new StudentProfileBox();
        vm.expectRevert();
        box.setStudent("", 1, true);
        vm.expectRevert();
        box.setStudent("Leo", 0, true);
    }
}
