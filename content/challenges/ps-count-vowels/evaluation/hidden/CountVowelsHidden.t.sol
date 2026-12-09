// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CountVowels.sol";

contract CountVowelsHiddenTest is Test {
    function testHiddenUppercaseAndMixed() public {
        CountVowels c = new CountVowels();
        assertEq(c.countVowels("AEIOU"), 5);
        assertEq(c.countVowels("Smart Contract"), 3);
    }

    function testHiddenEmptyAndOnlyVowels() public {
        CountVowels c = new CountVowels();
        assertEq(c.countVowels(""), 0);
        assertEq(c.countVowels("aeiouAEIOU"), 10);
        assertEq(c.countVowels("bcdfg 123"), 0);
    }
}
