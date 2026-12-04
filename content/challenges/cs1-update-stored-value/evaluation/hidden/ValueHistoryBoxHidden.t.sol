// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ValueHistoryBox.sol";

contract ValueHistoryBoxHiddenTest is Test {
    function testHiddenSequentialUpdates() public {
        ValueHistoryBox box = new ValueHistoryBox(1);
        box.updateValue(2);
        box.updateValue(9);
        assertEq(box.currentValue(), 9);
        assertEq(box.previousValue(), 2);
        assertEq(box.updateCount(), 2);
    }
}
