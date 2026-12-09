// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/FizzBuzz.sol";

contract FizzBuzzTest is Test {
    function testFizzAndBuzz() public {
        FizzBuzz c = new FizzBuzz();
        assertEq(c.fizzBuzz(9), "Fizz");
        assertEq(c.fizzBuzz(10), "Buzz");
    }

    function testFizzBuzz() public {
        FizzBuzz c = new FizzBuzz();
        assertEq(c.fizzBuzz(15), "FizzBuzz");
    }

    function testPlainNumber() public {
        FizzBuzz c = new FizzBuzz();
        assertEq(c.fizzBuzz(7), "7");
    }
}
