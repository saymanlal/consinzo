// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MissingNumber.sol";

contract MissingNumberTest is Test {
    function testMissingInMiddle() public {
        MissingNumber c = new MissingNumber();
        uint256[] memory a = new uint256[](3);
        a[0] = 3;
        a[1] = 0;
        a[2] = 1;
        assertEq(c.missingNumber(a), 2);
    }

    function testMissingAtEnd() public {
        MissingNumber c = new MissingNumber();
        uint256[] memory a = new uint256[](2);
        a[0] = 0;
        a[1] = 1;
        assertEq(c.missingNumber(a), 2);
    }
}
