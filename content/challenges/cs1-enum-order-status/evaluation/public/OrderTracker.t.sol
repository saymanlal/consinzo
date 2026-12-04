// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/OrderTracker.sol";

contract OrderTrackerTest is Test {
    function testValidLifecycle() public {
        OrderTracker ot = new OrderTracker();
        assertEq(uint256(ot.status()), 0);
        ot.markShipped();
        assertEq(uint256(ot.status()), 1);
        ot.markDelivered();
        assertEq(uint256(ot.status()), 2);
    }
}
