// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ValidParentheses.sol";

contract ValidParenthesesHiddenTest is Test {
    function testHiddenNestedAndEmpty() public {
        ValidParentheses c = new ValidParentheses();
        assertTrue(c.isValid(""));
        assertTrue(c.isValid("{[()]}"));
        assertTrue(c.isValid("((()))[]"));
    }

    function testHiddenCloserFirstAndLeftover() public {
        ValidParentheses c = new ValidParentheses();
        assertFalse(c.isValid(")"));
        assertFalse(c.isValid("())"));
        assertFalse(c.isValid("(()"));
        assertFalse(c.isValid("(]"));
        assertFalse(c.isValid("}{"));
    }
}
