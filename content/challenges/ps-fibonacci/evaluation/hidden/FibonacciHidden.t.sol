// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Fibonacci.sol";

contract FibonacciHiddenTest is Test {
    function testHiddenTenAndTwenty() public {
        Fibonacci c = new Fibonacci();
        assertEq(c.fib(10), 55);
        assertEq(c.fib(20), 6765);
    }

    function testHiddenFifty() public {
        Fibonacci c = new Fibonacci();
        assertEq(c.fib(50), 12586269025);
    }
}
