// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ScoreValidator.sol";

contract ScoreValidatorHiddenTest is Test {
    function testHiddenRejectsZeroAndOverMax() public {
        ScoreValidator sv = new ScoreValidator();
        vm.expectRevert();
        sv.recordScore(address(0), 50);
        vm.expectRevert();
        sv.recordScore(address(0x1234), 0);
        vm.expectRevert();
        sv.recordScore(address(0x1234), 101);
    }
}
