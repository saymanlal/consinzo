// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SimpleBank.sol";

contract SimpleBankTest is Test {
    function testDepositAndWithdraw() public {
        SimpleBank bank = new SimpleBank();
        address alice = address(0xA11CE);
        vm.deal(alice, 5 ether);
        vm.prank(alice);
        bank.deposit{value: 2 ether}();
        assertEq(bank.balances(alice), 2 ether);
        vm.prank(alice);
        bank.withdraw(1 ether);
        assertEq(bank.balances(alice), 1 ether);
        assertEq(alice.balance, 4 ether);
    }
}
