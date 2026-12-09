// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Gcd.sol";

contract GcdTest is Test {
    function testCommonDivisor() public {
        Gcd c = new Gcd();
        assertEq(c.gcd(12, 18), 6);
    }

    function testWithZero() public {
        Gcd c = new Gcd();
        assertEq(c.gcd(7, 0), 7);
    }
}
