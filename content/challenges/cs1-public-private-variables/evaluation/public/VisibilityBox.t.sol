// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/VisibilityBox.sol";

contract VisibilityBoxTest is Test {
    function testPublicAndPrivateAccess() public {
        VisibilityBox box = new VisibilityBox(1337);
        box.incrementPublic();
        assertEq(box.publicCount(), 1);
        assertTrue(box.verifyCode(1337));
        assertFalse(box.verifyCode(9999));
    }
}
