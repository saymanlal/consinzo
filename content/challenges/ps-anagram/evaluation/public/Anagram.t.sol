// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Anagram.sol";

contract AnagramTest is Test {
    function testAnagram() public {
        Anagram c = new Anagram();
        assertTrue(c.isAnagram("listen", "silent"));
    }

    function testNotAnagram() public {
        Anagram c = new Anagram();
        assertFalse(c.isAnagram("rat", "car"));
    }
}
