// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Adder.sol";

contract AdderHiddenTest is Test {
    function testHiddenOverflowReverts() public {
        Adder adder = new Adder();
        vm.expectRevert();
        adder.add(type(uint256).max, 1);
    }
}
