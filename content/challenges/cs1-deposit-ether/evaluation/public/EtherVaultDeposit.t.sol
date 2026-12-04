// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EtherVaultDeposit.sol";

contract EtherVaultDepositTest is Test {
    function testMinDepositAccepted() public {
        EtherVaultDeposit v = new EtherVaultDeposit(0.1 ether);
        address alice = address(0xA11CE);
        vm.deal(alice, 1 ether);
        vm.prank(alice);
        v.deposit{value: 0.5 ether}();
        assertEq(v.deposits(alice), 0.5 ether);
        assertEq(v.contractBalance(), 0.5 ether);
    }
}
