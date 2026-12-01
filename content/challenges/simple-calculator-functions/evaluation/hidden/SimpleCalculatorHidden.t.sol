// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/SimpleCalculator.sol";

contract SimpleCalculatorHiddenTest is Test {
    function testHiddenUnderflowCustomErrorAndEdgeCases() public {
        SimpleCalculator calc = new SimpleCalculator();
        assertEq(calc.add(0, 0), 0);
        assertEq(calc.mul(99, 0), 0);
        assertEq(calc.div(9, 2), 4);
        vm.expectRevert(abi.encodeWithSelector(SimpleCalculator.Underflow.selector, uint256(3), uint256(10)));
        calc.sub(3, 10);
    }
}
