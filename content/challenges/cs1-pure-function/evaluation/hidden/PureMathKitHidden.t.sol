// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PureMathKit.sol";

contract PureMathKitHiddenTest is Test {
    function testHiddenZeroAndBounds() public {
        PureMathKit kit = new PureMathKit();
        assertEq(kit.sumUpTo(0), 0);
        assertEq(kit.power(9, 0), 1);
        vm.expectRevert();
        kit.sumUpTo(1001);
    }
}
