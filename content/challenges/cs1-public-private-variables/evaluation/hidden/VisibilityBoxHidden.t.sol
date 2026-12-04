// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/VisibilityBox.sol";

contract VisibilityBoxHiddenTest is Test {
    function testHiddenMultipleIncrements() public {
        VisibilityBox box = new VisibilityBox(0);
        box.incrementPublic();
        box.incrementPublic();
        box.incrementPublic();
        assertEq(box.publicCount(), 3);
        assertTrue(box.verifyCode(0));
    }
}
