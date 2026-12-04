// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/PureMathKit.sol";

contract PureMathKitTest is Test {
    function testPureMath() public {
        PureMathKit kit = new PureMathKit();
        assertEq(kit.sumUpTo(10), 55);
        assertEq(kit.power(2, 5), 32);
    }
}
