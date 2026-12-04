// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ParityChecker.sol";

contract ParityCheckerHiddenTest is Test {
    function testHiddenZeroAndLargeOdd() public {
        ParityChecker p = new ParityChecker();
        assertTrue(p.isEven(0));
        assertEq(p.parityLabel(0), "even");
        assertFalse(p.isEven(999999));
        assertEq(p.parityLabel(999999), "odd");
    }
}
