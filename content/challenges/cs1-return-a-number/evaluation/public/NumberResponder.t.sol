// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NumberResponder.sol";

contract NumberResponderTest is Test {
    function testMagicAndDouble() public {
        NumberResponder nr = new NumberResponder();
        assertEq(nr.getMagic(), 42);
        (uint256 a, uint256 b) = nr.doubleAndEcho(9);
        assertEq(a, 9);
        assertEq(b, 18);
    }
}
