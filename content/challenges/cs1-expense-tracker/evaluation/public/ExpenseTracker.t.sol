// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ExpenseTracker.sol";

contract ExpenseTrackerTest is Test {
    function testAddAndSummarizeExpenses() public {
        ExpenseTracker et = new ExpenseTracker();
        address alice = address(0xA11CE);
        vm.startPrank(alice);
        et.addExpense("RPC Node", "Infra", 49);
        et.addExpense("Domain", "Infra", 15);
        et.addExpense("Audit", "Security", 200);
        vm.stopPrank();
        assertEq(et.totalSpent(alice), 264);
        assertEq(et.categorySpent(alice, "Infra"), 64);
        assertEq(et.getExpenses(alice).length, 3);
    }
}
