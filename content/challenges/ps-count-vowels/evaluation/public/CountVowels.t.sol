// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CountVowels.sol";

contract CountVowelsTest is Test {
    function testLowercase() public {
        CountVowels c = new CountVowels();
        assertEq(c.countVowels("hello"), 2);
    }

    function testNoVowels() public {
        CountVowels c = new CountVowels();
        assertEq(c.countVowels("SKY"), 0);
    }
}
