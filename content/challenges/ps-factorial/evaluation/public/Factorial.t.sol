// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Factorial.sol";

contract FactorialTest is Test {
    function testSmallValues() public {
        Factorial c = new Factorial();
        assertEq(c.factorial(5), 120);
        assertEq(c.factorial(3), 6);
    }

    function testZeroIsOne() public {
        Factorial c = new Factorial();
        assertEq(c.factorial(0), 1);
    }
}
