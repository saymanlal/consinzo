// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ExpenseTracker.sol";

contract ExpenseTrackerHiddenTest is Test {
    function testHiddenRejectsZeroAmount() public {
        ExpenseTracker et = new ExpenseTracker();
        vm.expectRevert();
        et.addExpense("Free", "Other", 0);
    }
}
