// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MissingNumber.sol";

contract MissingNumberHiddenTest is Test {
    function testHiddenMissingZero() public {
        MissingNumber c = new MissingNumber();
        uint256[] memory a = new uint256[](3);
        a[0] = 1;
        a[1] = 2;
        a[2] = 3;
        assertEq(c.missingNumber(a), 0);
        uint256[] memory b = new uint256[](1);
        b[0] = 1;
        assertEq(c.missingNumber(b), 0);
    }

    function testHiddenLongerAndEmpty() public {
        MissingNumber c = new MissingNumber();
        uint256[] memory a = new uint256[](9);
        a[0] = 9;
        a[1] = 6;
        a[2] = 4;
        a[3] = 2;
        a[4] = 3;
        a[5] = 5;
        a[6] = 7;
        a[7] = 0;
        a[8] = 1;
        assertEq(c.missingNumber(a), 8);
        uint256[] memory e = new uint256[](0);
        assertEq(c.missingNumber(e), 0);
        uint256[] memory b = new uint256[](1);
        b[0] = 0;
        assertEq(c.missingNumber(b), 1);
    }
}
