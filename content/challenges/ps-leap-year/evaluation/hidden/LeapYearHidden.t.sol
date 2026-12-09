// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/LeapYear.sol";

contract LeapYearHiddenTest is Test {
    function testHiddenMoreCenturies() public {
        LeapYear c = new LeapYear();
        assertFalse(c.isLeapYear(2100));
        assertFalse(c.isLeapYear(1700));
        assertTrue(c.isLeapYear(2400));
        assertTrue(c.isLeapYear(1600));
    }

    function testHiddenOrdinary() public {
        LeapYear c = new LeapYear();
        assertTrue(c.isLeapYear(1996));
        assertFalse(c.isLeapYear(2022));
        assertFalse(c.isLeapYear(2026));
        assertTrue(c.isLeapYear(4));
    }
}
