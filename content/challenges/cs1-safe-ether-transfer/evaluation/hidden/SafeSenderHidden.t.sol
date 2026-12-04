// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/SafeSender.sol";

contract RejectsEth {}

contract SafeSenderHiddenTest is Test {
    function testHiddenRevertsWhenRecipientRefusesEthAndPreservesBalance() public {
        SafeSender s = new SafeSender();
        RejectsEth bad = new RejectsEth();
        address alice = address(0xA11CE);
        vm.deal(alice, 2 ether);
        vm.prank(alice);
        s.deposit{value: 1 ether}();
        vm.prank(alice);
        vm.expectRevert();
        s.sendTo(payable(address(bad)), 0.5 ether);
        assertEq(s.balances(alice), 1 ether);
    }
}
