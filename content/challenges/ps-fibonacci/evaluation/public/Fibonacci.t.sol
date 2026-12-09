// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Fibonacci.sol";

contract FibonacciTest is Test {
    function testFirstNumbers() public {
        Fibonacci c = new Fibonacci();
        assertEq(c.fib(0), 0);
        assertEq(c.fib(1), 1);
        assertEq(c.fib(2), 1);
    }

    function testSixthIsEight() public {
        Fibonacci c = new Fibonacci();
        assertEq(c.fib(6), 8);
    }
}
