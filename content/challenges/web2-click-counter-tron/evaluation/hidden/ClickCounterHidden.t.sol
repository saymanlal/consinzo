// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ClickCounter.sol";

contract ClickCounterHiddenTest is Test {
    function testHiddenDecrementAtZeroReverts() public {
        ClickCounter c = new ClickCounter();
        vm.expectRevert();
        c.decrement();
    }
}
