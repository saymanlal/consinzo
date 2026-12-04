// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DonationManager.sol";

contract DonationManagerTest is Test {
    function testDonateAndWithdraw() public {
        DonationManager dm = new DonationManager();
        address ben = address(0xBEEF);
        uint256 cid = dm.createCause(payable(ben), "Open Source Docs");
        address donor = address(0xA11CE);
        vm.deal(donor, 2 ether);
        vm.prank(donor);
        dm.donate{value: 1.5 ether}(cid);
        assertEq(dm.donorTotals(cid, donor), 1.5 ether);
        vm.prank(ben);
        dm.withdrawCause(cid);
        assertEq(ben.balance, 1.5 ether);
    }
}
