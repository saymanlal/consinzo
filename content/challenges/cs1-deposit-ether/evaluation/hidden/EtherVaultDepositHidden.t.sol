// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EtherVaultDeposit.sol";

contract EtherVaultDepositHiddenTest is Test {
    function testHiddenRejectsBelowMin() public {
        EtherVaultDeposit v = new EtherVaultDeposit(0.2 ether);
        address bob = address(0xB0B);
        vm.deal(bob, 1 ether);
        vm.prank(bob);
        vm.expectRevert();
        v.deposit{value: 0.1 ether}();
    }
}
