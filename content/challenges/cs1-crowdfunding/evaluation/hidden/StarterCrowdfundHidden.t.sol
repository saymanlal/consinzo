// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterCrowdfund.sol";

contract StarterCrowdfundHiddenTest is Test {
    function testHiddenGoalMissedRefundsCleanly() public {
        StarterCrowdfund cf = new StarterCrowdfund(5 ether, 1 days);
        address b = address(0xB0B);
        vm.deal(b, 2 ether);
        vm.prank(b);
        cf.pledge{value: 1 ether}();
        vm.warp(block.timestamp + 2 days);
        vm.prank(b);
        cf.refund();
        assertEq(b.balance, 2 ether);
        vm.prank(b);
        vm.expectRevert();
        cf.refund();
    }
}
