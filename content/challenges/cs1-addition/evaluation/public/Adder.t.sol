// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Adder.sol";

contract AdderTest is Test {
    function testAddAndRunningTotal() public {
        Adder adder = new Adder();
        assertEq(adder.add(15, 27), 42);
        assertEq(adder.addToTotal(10), 10);
        assertEq(adder.addToTotal(25), 35);
    }
}
