// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DonationManager.sol";

contract DonationManagerHiddenTest is Test {
    function testHiddenIsolatesCausesAndBlocksNonBeneficiary() public {
        DonationManager dm = new DonationManager();
        address ben1 = address(0x1111);
        address ben2 = address(0x2222);
        uint256 c1 = dm.createCause(payable(ben1), "C1");
        uint256 c2 = dm.createCause(payable(ben2), "C2");
        vm.deal(address(this), 5 ether);
        dm.donate{value: 1 ether}(c1);
        dm.donate{value: 2 ether}(c2);
        vm.prank(ben2);
        vm.expectRevert();
        dm.withdrawCause(c1);
        vm.prank(ben1);
        dm.withdrawCause(c1);
        assertEq(ben1.balance, 1 ether);
        assertEq(address(dm).balance, 2 ether);
    }
}
