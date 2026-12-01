// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/SimpleCalculator.sol";

contract SimpleCalculatorTest is Test {
    SimpleCalculator public calc;

    function setUp() public {
        calc = new SimpleCalculator();
    }

    function testAddAndMul() public view {
        assertEq(calc.add(12, 30), 42);
        assertEq(calc.mul(6, 7), 42);
    }

    function testSubAndDiv() public view {
        assertEq(calc.sub(50, 8), 42);
        assertEq(calc.div(84, 2), 42);
    }

    function testDivisionByZeroReverts() public {
        vm.expectRevert(SimpleCalculator.DivisionByZero.selector);
        calc.div(10, 0);
    }
}
