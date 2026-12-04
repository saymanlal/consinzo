// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Subtractor.sol";

contract SubtractorHiddenTest is Test {
    function testHiddenSafeSubRevertsWhenBExceedsA() public {
        Subtractor s = new Subtractor();
        vm.expectRevert();
        s.safeSub(3, 10);
        assertEq(s.absDiff(5, 5), 0);
    }
}
