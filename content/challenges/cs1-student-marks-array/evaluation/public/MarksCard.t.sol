// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MarksCard.sol";

contract MarksCardTest is Test {
    function testSetAndAverage() public {
        MarksCard mc = new MarksCard();
        mc.setMark(0, 80);
        mc.setMark(1, 90);
        mc.setMark(2, 70);
        mc.setMark(3, 100);
        mc.setMark(4, 60);
        assertEq(mc.getMark(3), 100);
        assertEq(mc.averageMark(), 80);
    }
}
