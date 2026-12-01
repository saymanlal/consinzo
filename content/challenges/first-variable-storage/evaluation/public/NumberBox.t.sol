// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/NumberBox.sol";

contract NumberBoxTest is Test {
    NumberBox public box;

    function setUp() public {
        box = new NumberBox(42);
    }

    function testInitialNumber() public view {
        assertEq(box.getNumber(), 42);
    }

    function testSetNumberUpdatesState() public {
        box.setNumber(99);
        assertEq(box.getNumber(), 99);
    }

    function testClearResetsToZero() public {
        box.clear();
        assertEq(box.getNumber(), 0);
    }
}
