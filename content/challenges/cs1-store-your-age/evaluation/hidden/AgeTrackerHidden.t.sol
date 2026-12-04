// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/AgeTracker.sol";

contract AgeTrackerHiddenTest is Test {
    function testHiddenRejectsZeroOrHugeAge() public {
        AgeTracker tracker = new AgeTracker(25);
        vm.expectRevert();
        tracker.setAge(0);
        vm.expectRevert();
        tracker.setAge(200);
        assertEq(tracker.getAge(), 25);
    }
}
