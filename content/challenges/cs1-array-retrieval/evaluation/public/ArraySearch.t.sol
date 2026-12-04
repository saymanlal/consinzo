// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArraySearch.sol";

contract ArraySearchTest is Test {
    function testRetrievalAndSearch() public {
        ArraySearch s = new ArraySearch();
        s.addValue(12);
        s.addValue(99);
        s.addValue(41);
        assertEq(s.at(1), 99);
        assertTrue(s.contains(41));
        assertFalse(s.contains(500));
        assertEq(s.maxValue(), 99);
    }
}
