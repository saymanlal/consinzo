// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/TreasuryWithdraw.sol";

contract TreasuryWithdrawTest is Test {
    function testPartialAndFullWithdraw() public {
        TreasuryWithdraw tw = new TreasuryWithdraw();
        address alice = address(0xA11CE);
        vm.deal(alice, 4 ether);
        vm.prank(alice);
        tw.deposit{value: 3 ether}();
        vm.prank(alice);
        tw.withdraw(1 ether);
        assertEq(tw.balances(alice), 2 ether);
        vm.prank(alice);
        tw.withdrawAll();
        assertEq(tw.balances(alice), 0);
        assertEq(alice.balance, 4 ether);
    }
}
