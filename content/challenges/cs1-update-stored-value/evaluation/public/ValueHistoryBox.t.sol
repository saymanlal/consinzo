// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ValueHistoryBox.sol";

contract ValueHistoryBoxTest is Test {
    function testHistoryTracking() public {
        ValueHistoryBox box = new ValueHistoryBox(10);
        box.updateValue(25);
        assertEq(box.currentValue(), 25);
        assertEq(box.previousValue(), 10);
        assertEq(box.updateCount(), 1);
    }
}
