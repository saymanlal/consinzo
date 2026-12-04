// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterCrowdfund.sol";

contract StarterCrowdfundTest is Test {
    function testGoalMetClaim() public {
        address creator = address(0xC001);
        vm.prank(creator);
        StarterCrowdfund cf = new StarterCrowdfund(2 ether, 7 days);
        address backer = address(0xA11CE);
        vm.deal(backer, 3 ether);
        vm.prank(backer);
        cf.pledge{value: 2 ether}();
        vm.warp(block.timestamp + 8 days);
        vm.prank(creator);
        cf.claimFunds();
        assertTrue(cf.claimed());
        assertEq(creator.balance, 2 ether);
    }
}
