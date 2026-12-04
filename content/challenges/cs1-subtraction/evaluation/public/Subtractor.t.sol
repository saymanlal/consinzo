// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Subtractor.sol";

contract SubtractorTest is Test {
    function testSafeSubAndAbsDiff() public {
        Subtractor s = new Subtractor();
        assertEq(s.safeSub(20, 7), 13);
        assertEq(s.absDiff(7, 20), 13);
        assertEq(s.absDiff(20, 7), 13);
    }
}
