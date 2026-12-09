// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ValidParentheses.sol";

contract ValidParenthesesTest is Test {
    function testValid() public {
        ValidParentheses c = new ValidParentheses();
        assertTrue(c.isValid("()"));
        assertTrue(c.isValid("()[]{}"));
    }

    function testInvalid() public {
        ValidParentheses c = new ValidParentheses();
        assertFalse(c.isValid("([)]"));
        assertFalse(c.isValid("("));
    }
}
