// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/NumberBox.sol";

contract NumberBoxHiddenTest is Test {
    function testHiddenMultipleUpdatesPersist() public {
        NumberBox box = new NumberBox(7);
        assertEq(box.getNumber(), 7);
        box.setNumber(123456);
        assertEq(box.getNumber(), 123456);
        box.clear();
        assertEq(box.getNumber(), 0);
        box.setNumber(1);
        assertEq(box.getNumber(), 1);
    }
}
