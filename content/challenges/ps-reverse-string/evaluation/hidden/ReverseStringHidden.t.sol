// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ReverseString.sol";

contract ReverseStringHiddenTest is Test {
    function testHiddenSingleAndPalindrome() public {
        ReverseString c = new ReverseString();
        assertEq(c.reverse("x"), "x");
        assertEq(c.reverse("level"), "level");
    }

    function testHiddenSentence() public {
        ReverseString c = new ReverseString();
        assertEq(c.reverse("hello world"), "dlrow olleh");
        assertEq(c.reverse("Web3 2026"), "6202 3beW");
    }
}
