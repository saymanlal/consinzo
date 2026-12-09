// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DigitSum.sol";

contract DigitSumTest is Test {
    function testThreeDigits() public {
        DigitSum c = new DigitSum();
        assertEq(c.digitSum(123), 6);
    }

    function testZero() public {
        DigitSum c = new DigitSum();
        assertEq(c.digitSum(0), 0);
    }
}
