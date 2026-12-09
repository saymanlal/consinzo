// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/LeapYear.sol";

contract LeapYearTest is Test {
    function testOrdinaryYears() public {
        LeapYear c = new LeapYear();
        assertTrue(c.isLeapYear(2024));
        assertFalse(c.isLeapYear(2023));
    }

    function testCenturies() public {
        LeapYear c = new LeapYear();
        assertFalse(c.isLeapYear(1900));
        assertTrue(c.isLeapYear(2000));
    }
}
