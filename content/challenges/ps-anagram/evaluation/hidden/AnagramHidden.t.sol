// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Anagram.sol";

contract AnagramHiddenTest is Test {
    function testHiddenLengthAndCounts() public {
        Anagram c = new Anagram();
        assertFalse(c.isAnagram("ab", "abc"));
        assertFalse(c.isAnagram("aab", "abb"));
        assertTrue(c.isAnagram("aabb", "baba"));
    }

    function testHiddenEmptyAndSame() public {
        Anagram c = new Anagram();
        assertTrue(c.isAnagram("", ""));
        assertTrue(c.isAnagram("z", "z"));
        assertFalse(c.isAnagram("a", "b"));
        assertTrue(c.isAnagram("anagram", "nagaram"));
    }
}
