// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SimpleBank.sol";

contract SimpleBankHiddenTest is Test {
    function testHiddenOverdrawAndZeroDepositRevert() public {
        SimpleBank bank = new SimpleBank();
        address bob = address(0xB0B);
        vm.deal(bob, 2 ether);
        vm.prank(bob);
        vm.expectRevert();
        bank.deposit{value: 0}();
        vm.prank(bob);
        bank.deposit{value: 1 ether}();
        vm.prank(bob);
        vm.expectRevert();
        bank.withdraw(2 ether);
    }
}
