// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Factorial.sol";

contract FactorialHiddenTest is Test {
    function testHiddenOneAndTen() public {
        Factorial c = new Factorial();
        assertEq(c.factorial(1), 1);
        assertEq(c.factorial(10), 3628800);
    }

    function testHiddenLarge() public {
        Factorial c = new Factorial();
        assertEq(c.factorial(15), 1307674368000);
    }
}
