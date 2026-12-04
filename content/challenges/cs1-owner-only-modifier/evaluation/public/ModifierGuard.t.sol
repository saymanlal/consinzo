// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ModifierGuard.sol";

contract ModifierGuardTest is Test {
    function testOwnerModifierAndTransfer() public {
        ModifierGuard mg = new ModifierGuard();
        mg.setConfig(777);
        assertEq(mg.configValue(), 777);
        address bob = address(0xB0B);
        mg.transferOwnership(bob);
        vm.prank(bob);
        mg.setConfig(888);
        assertEq(mg.configValue(), 888);
    }
}
