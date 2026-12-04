// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/BasicCalculator.sol";

contract BasicCalculatorTest is Test {
    function testAllOps() public {
        BasicCalculator c = new BasicCalculator();
        assertEq(c.add(8, 4), 12);
        assertEq(c.sub(8, 4), 4);
        assertEq(c.mul(8, 4), 32);
        assertEq(c.div(8, 4), 2);
    }
}
