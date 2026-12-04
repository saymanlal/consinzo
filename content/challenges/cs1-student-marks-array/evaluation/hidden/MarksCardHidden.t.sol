// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MarksCard.sol";

contract MarksCardHiddenTest is Test {
    function testHiddenBoundsCheck() public {
        MarksCard mc = new MarksCard();
        vm.expectRevert();
        mc.setMark(5, 80);
        vm.expectRevert();
        mc.setMark(0, 105);
        vm.expectRevert();
        mc.getMark(5);
    }
}
