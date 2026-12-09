// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LeapYear {
    function isLeapYear(uint256 year) public pure returns (bool) {
        return year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
    }
}
