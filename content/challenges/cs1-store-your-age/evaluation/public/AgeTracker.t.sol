// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/AgeTracker.sol";

contract AgeTrackerTest is Test {
    function testAgeOperations() public {
        AgeTracker tracker = new AgeTracker(20);
        assertEq(tracker.getAge(), 20);
        tracker.celebrateBirthday();
        assertEq(tracker.getAge(), 21);
        tracker.setAge(30);
        assertEq(tracker.getAge(), 30);
    }
}
