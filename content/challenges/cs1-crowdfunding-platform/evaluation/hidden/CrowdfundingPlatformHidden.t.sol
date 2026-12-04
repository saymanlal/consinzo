// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CrowdfundingPlatform.sol";

contract CrowdfundingPlatformHiddenTest is Test {
    function testHiddenFailedCampaignRefunds() public {
        CrowdfundingPlatform plat = new CrowdfundingPlatform();
        uint256 id = plat.launch("Underfunded", 10 ether, 2 days);
        address b = address(0xB0B);
        vm.deal(b, 5 ether);
        vm.prank(b);
        plat.pledge{value: 1 ether}(id);
        vm.warp(block.timestamp + 3 days);
        vm.prank(b);
        plat.refund(id);
        assertEq(b.balance, 5 ether);
    }
}
