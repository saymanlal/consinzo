// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/TreasuryWithdraw.sol";

contract TreasuryWithdrawHiddenTest is Test {
    function testHiddenCrossUserWithdrawalBlocked() public {
        TreasuryWithdraw tw = new TreasuryWithdraw();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        vm.deal(alice, 2 ether);
        vm.prank(alice);
        tw.deposit{value: 2 ether}();
        vm.prank(bob);
        vm.expectRevert();
        tw.withdrawAll();
    }
}
