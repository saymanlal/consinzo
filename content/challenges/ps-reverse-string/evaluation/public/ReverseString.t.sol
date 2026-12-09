// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ReverseString.sol";

contract ReverseStringTest is Test {
    function testReversesWord() public {
        ReverseString c = new ReverseString();
        assertEq(c.reverse("abc"), "cba");
    }

    function testEmpty() public {
        ReverseString c = new ReverseString();
        assertEq(c.reverse(""), "");
    }
}
