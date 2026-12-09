// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DigitSum.sol";

contract DigitSumHiddenTest is Test {
    function testHiddenWithZeros() public {
        DigitSum c = new DigitSum();
        assertEq(c.digitSum(1000), 1);
        assertEq(c.digitSum(9009), 18);
    }

    function testHiddenLarge() public {
        DigitSum c = new DigitSum();
        assertEq(c.digitSum(9), 9);
        assertEq(c.digitSum(987654321), 45);
    }
}
