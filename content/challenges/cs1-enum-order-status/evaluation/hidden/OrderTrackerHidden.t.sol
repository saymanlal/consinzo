// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/OrderTracker.sol";

contract OrderTrackerHiddenTest is Test {
    function testHiddenInvalidTransitionReverts() public {
        OrderTracker ot = new OrderTracker();
        vm.expectRevert();
        ot.markDelivered();
        ot.cancel();
        assertEq(uint256(ot.status()), 3);
        vm.expectRevert();
        ot.markShipped();
    }
}
