// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DynamicQueue.sol";

contract DynamicQueueTest is Test {
    function testPushAndPop() public {
        DynamicQueue q = new DynamicQueue();
        q.pushItem(10);
        q.pushItem(20);
        assertEq(q.count(), 2);
        uint256[] memory all = q.getAll();
        assertEq(all[0], 10);
        assertEq(all[1], 20);
        q.popLast();
        assertEq(q.count(), 1);
    }
}
