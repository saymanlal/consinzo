// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DynamicQueue.sol";

contract DynamicQueueHiddenTest is Test {
    function testHiddenPopEmptyReverts() public {
        DynamicQueue q = new DynamicQueue();
        vm.expectRevert();
        q.popLast();
    }
}
