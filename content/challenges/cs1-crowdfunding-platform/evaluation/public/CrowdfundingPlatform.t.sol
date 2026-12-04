// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CrowdfundingPlatform.sol";

contract CrowdfundingPlatformTest is Test {
    function testLaunchPledgeAndClaim() public {
        CrowdfundingPlatform plat = new CrowdfundingPlatform();
        address creator = address(0xC001);
        vm.prank(creator);
        uint256 id = plat.launch("Solidity DevTools", 2 ether, 5 days);
        address backer = address(0xA11CE);
        vm.deal(backer, 3 ether);
        vm.prank(backer);
        plat.pledge{value: 2 ether}(id);
        vm.warp(block.timestamp + 6 days);
        vm.prank(creator);
        plat.claim(id);
        assertEq(creator.balance, 2 ether);
    }
}
