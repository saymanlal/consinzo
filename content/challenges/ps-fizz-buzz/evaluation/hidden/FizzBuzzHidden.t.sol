// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/FizzBuzz.sol";

contract FizzBuzzHiddenTest is Test {
    function testHiddenMultiDigitNumbers() public {
        FizzBuzz c = new FizzBuzz();
        assertEq(c.fizzBuzz(98), "98");
        assertEq(c.fizzBuzz(1001), "1001");
    }

    function testHiddenLargeMultiples() public {
        FizzBuzz c = new FizzBuzz();
        assertEq(c.fizzBuzz(300), "FizzBuzz");
        assertEq(c.fizzBuzz(303), "Fizz");
        assertEq(c.fizzBuzz(305), "Buzz");
        assertEq(c.fizzBuzz(1), "1");
    }
}
