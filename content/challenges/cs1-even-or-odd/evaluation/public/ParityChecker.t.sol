// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ParityChecker.sol";

contract ParityCheckerTest is Test {
    function testParity() public {
        ParityChecker p = new ParityChecker();
        assertTrue(p.isEven(10));
        assertFalse(p.isEven(7));
        assertEq(p.parityLabel(7), "odd");
    }
}
