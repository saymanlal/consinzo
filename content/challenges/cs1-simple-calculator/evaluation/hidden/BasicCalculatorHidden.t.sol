// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/BasicCalculator.sol";

contract BasicCalculatorHiddenTest is Test {
    function testHiddenRevertsOnDivZeroAndUnderflow() public {
        BasicCalculator c = new BasicCalculator();
        vm.expectRevert();
        c.div(10, 0);
        vm.expectRevert();
        c.sub(2, 9);
    }
}
