// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/Gcd.sol";

contract GcdHiddenTest is Test {
    function testHiddenCoprimeAndEqual() public {
        Gcd c = new Gcd();
        assertEq(c.gcd(17, 5), 1);
        assertEq(c.gcd(9, 9), 9);
    }

    function testHiddenOrderAndZeroFirst() public {
        Gcd c = new Gcd();
        assertEq(c.gcd(18, 12), 6);
        assertEq(c.gcd(0, 5), 5);
        assertEq(c.gcd(1071, 462), 21);
    }
}
