// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ScoreValidator.sol";

contract ScoreValidatorTest is Test {
    function testValidScoreRecorded() public {
        ScoreValidator sv = new ScoreValidator();
        address s = address(0x1234);
        sv.recordScore(s, 85);
        assertEq(sv.scores(s), 85);
    }
}
