// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SafeSender.sol";

contract SafeSenderTest is Test {
    function testSafeTransfer() public {
        SafeSender s = new SafeSender();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        vm.deal(alice, 3 ether);
        vm.prank(alice);
        s.deposit{value: 2 ether}();
        vm.prank(alice);
        s.sendTo(payable(bob), 1.5 ether);
        assertEq(s.balances(alice), 0.5 ether);
        assertEq(bob.balance, 1.5 ether);
    }
}
