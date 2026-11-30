// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ClickCounter.sol";

contract ClickCounterTest is Test {
    function testIncrementAndDecrement() public {
        ClickCounter c = new ClickCounter();
        assertEq(c.count(), 0);
        c.increment();
        c.increment();
        assertEq(c.count(), 2);
        c.decrement();
        assertEq(c.count(), 1);
        c.reset();
        assertEq(c.count(), 0);
    }
}
